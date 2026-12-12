import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { paymentProviderCatalog, isPaymentProviderCode } from "@/lib/payments/provider-catalog";
import { encryptPaymentSecret } from "@/lib/payments/provider-secrets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const allowedKeys=new Set<string>(Object.values(paymentProviderCatalog).flatMap(p=>[...p.required]));
async function authorize(){
 const session=await getCurrentSession();
 return session?.user?.status==="ACTIVE" && session.user.role==="SUPER_ADMIN" ? session : null;
}
/** Intentionally fail closed. Flag may only be set after independent DB isolation audit. */
function storageReady(){
 return process.env.AREES_KSA_PAYMENT_DB_ISOLATED==="verified" &&
 !!process.env.AREES_PAYMENT_CREDENTIALS_KEY &&
 process.env.VERCEL_GIT_COMMIT_REF==="feature/arees-travel-ksa-rebrand-20261126";
}
export async function GET(){
 const session=await authorize();if(!session)return reply({error:"FORBIDDEN"},403);
 if(!storageReady())return reply({ready:false,providers:[],message:"يلزم إثبات عزل قاعدة البيانات وإعداد مفتاح التشفير قبل حفظ المفاتيح."},503);
 try{
  const records=await prisma.ksaPaymentProviderConfig.findMany({select:{provider:true,enabled:true,encryptedCredentials:true,updatedAt:true}});
  return reply({ready:true,providers:records.map(r=>({provider:r.provider,enabled:r.enabled,configuredFields:Object.keys(r.encryptedCredentials as Record<string,unknown>),updatedAt:r.updatedAt}))});
 }catch{return reply({ready:false,message:"مخزن إعدادات الدفع غير جاهز. تحقق من الترحيل على قاعدة معزولة."},503);}
}
export async function PUT(req:NextRequest){
 const session=await authorize();if(!session)return reply({error:"FORBIDDEN"},403);
 if(!storageReady())return reply({error:"STORAGE_NOT_READY",message:"الحفظ مغلق حتى التحقق من عزل قاعدة البيانات ومفتاح التشفير."},503);
 const body=await req.json().catch(()=>null);
 if(!body||typeof body.provider!=="string"||!isPaymentProviderCode(body.provider)||!body.credentials||typeof body.credentials!=="object"||Array.isArray(body.credentials)||body.enabled!==false)return reply({error:"INVALID_INPUT",message:"حفظ بيانات الاعتماد فقط؛ تفعيل الدفع الحقيقي غير متاح."},400);
 const fields=Object.entries(body.credentials as Record<string,unknown>);
 if(fields.length===0||fields.length>12||fields.some(([k,v])=>!allowedKeys.has(k)||!paymentProviderCatalog[body.provider as keyof typeof paymentProviderCatalog].required.includes(k as never)||typeof v!=="string"||v.trim().length===0||v.length>8192))return reply({error:"INVALID_CREDENTIALS"},400);
 try{
  const encrypted=Object.fromEntries(fields.map(([k,v])=>[k,encryptPaymentSecret(v as string)]));
  const previous=await prisma.ksaPaymentProviderConfig.findUnique({where:{provider:body.provider},select:{encryptedCredentials:true}});
  const merged={...((previous?.encryptedCredentials||{}) as Record<string,string>),...encrypted};
  await prisma.ksaPaymentProviderConfig.upsert({where:{provider:body.provider},create:{provider:body.provider,encryptedCredentials:merged,enabled:false,updatedById:session.user.id},update:{encryptedCredentials:merged,enabled:false,updatedById:session.user.id}});
  return reply({saved:true,enabled:false,configuredFields:Object.keys(merged)});
 }catch{return reply({error:"SAVE_UNAVAILABLE",message:"تعذر الحفظ. لم يتم تفعيل الدفع."},503);}
}
