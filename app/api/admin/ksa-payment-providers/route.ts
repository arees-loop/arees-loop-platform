import { isActivePaymentAdmin } from "@/lib/payments/payment-admin-authorization";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { paymentProviderCatalog, isPaymentProviderCode } from "@/lib/payments/provider-catalog";
import { encryptPaymentSecret } from "@/lib/payments/provider-secrets";
import { hasPaymentEncryptionKey, isPaymentSandbox, verifyPaymentTestDatabase } from "@/lib/payments/sandbox-environment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const allowedKeys=new Set<string>(Object.values(paymentProviderCatalog).flatMap(p=>[...p.required]));
async function authorize(){
 if (!isPaymentSandbox()) return null;
 const session=await getCurrentSession();
 return isActivePaymentAdmin(session?.user) ? session : null;
}
async function storageReady() {
 if (!isPaymentSandbox() || !hasPaymentEncryptionKey()) return false;
 try {
  await verifyPaymentTestDatabase();
  await prisma.ksaPaymentProviderConfig.findFirst({ select: { provider: true } });
  return true;
 } catch { return false; }
}
export async function GET(){
 const session=await authorize();if(!session)return reply({error:"FORBIDDEN"},403);
 if(!await storageReady())return reply({ready:false,providers:[],message:"يلزم إعداد مفتاح تشفير بيانات الدفع على الخادم قبل حفظ المفاتيح."},503);
 try{
  const records=await prisma.ksaPaymentProviderConfig.findMany({select:{provider:true,enabled:true,encryptedCredentials:true,updatedAt:true}});
  return reply({ready:true,providers:records.map(r=>({provider:r.provider,enabled:r.enabled,configuredFields:Object.keys(r.encryptedCredentials as Record<string,unknown>),updatedAt:r.updatedAt}))});
 }catch{return reply({ready:false,message:"جدول إعدادات الدفع غير جاهز في قاعدة البيانات الحالية؛ لم تُحفظ أي مفاتيح."},503);}
}
export async function PUT(req:NextRequest){
 const session=await authorize();if(!session)return reply({error:"FORBIDDEN"},403);
 if(!await storageReady())return reply({error:"STORAGE_NOT_READY",message:"الحفظ مغلق حتى إعداد مفتاح تشفير بيانات الدفع على الخادم."},503);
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
