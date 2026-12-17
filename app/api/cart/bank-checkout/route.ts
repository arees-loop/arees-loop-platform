import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {sendCartAdminMail,cartStatus,cartPaymentStatus,asRecord,CART_DOCUMENT,CART_MESSAGE,CART_STATUS,CART_VIEWED} from "@/lib/cart-order-workflow";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { findBankTransferNotes } from "@/lib/bank-transfer-notes";
import { calculateCartTotals } from "@/lib/cart-pricing";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TYPE = "CART_BANK_CHECKOUT";
const CREATED = "CART_BANK_CREATED";
const SUBMITTED = "CART_BANK_RECEIPT_SUBMITTED";
const VERIFIED = "CART_BANK_VERIFIED";
const REJECTED = "CART_BANK_REJECTED";
const fail = (message:string,status=400) => NextResponse.json({success:false,message},{status,headers:{"Cache-Control":"private, no-store"}});
const jsonData = (x:unknown):Record<string,unknown> => x && typeof x==="object" && !Array.isArray(x) ? x as Record<string,unknown> : {};
async function activeBanks(){
 const accounts=await prisma.bankTransferAccount.findMany({where:{active:true},orderBy:{createdAt:"desc"},select:{id:true,bankName:true,beneficiaryName:true,iban:true}});
 const notes=await findBankTransferNotes(accounts.map(a=>a.id));
 return accounts.map(a=>({...a,note:notes[a.id]||""}));
}
async function orderFor(reference:string,userId:string){
 return prisma.auditLog.findFirst({where:{entityType:TYPE,entityId:reference,action:CREATED,userId},select:{id:true,afterData:true,createdAt:true}});
}
async function lastEvent(reference:string){
 return prisma.auditLog.findFirst({where:{entityType:TYPE,entityId:reference,action:{in:[SUBMITTED,VERIFIED,REJECTED]}},orderBy:[{createdAt:"desc"},{id:"desc"}],select:{action:true,createdAt:true,afterData:true}});
}
export async function GET(req:NextRequest){
 const session=await getCurrentSession();
 if(!session||session.user.status!=="ACTIVE")return fail("سجّل الدخول لحفظ طلب التحويل البنكي.",401);
 try{
  const banks=await activeBanks();
  if(req.nextUrl.searchParams.get("history")==="true"){
   const orders=await prisma.auditLog.findMany({where:{userId:session.user.id,entityType:TYPE,action:CREATED},orderBy:{createdAt:"desc"},take:100,select:{entityId:true,createdAt:true,afterData:true}});
   const references=orders.map(o=>o.entityId).filter((s):s is string=>!!s);
   const actions=references.length?await prisma.auditLog.findMany({where:{entityType:TYPE,entityId:{in:references},action:{in:[SUBMITTED,VERIFIED,REJECTED,CART_STATUS,CART_DOCUMENT,CART_MESSAGE,CART_VIEWED]}},orderBy:[{createdAt:"desc"},{id:"desc"}],take:1200,select:{id:true,entityId:true,action:true,afterData:true,createdAt:true,userId:true}}):[];
   const vouchers=references.length?await prisma.auditLog.findMany({where:{entityType:TYPE,entityId:{in:references},action:"CART_SERVICE_VOUCHER_UPLOADED"},select:{entityId:true}}):[];
   const voucherRefs=new Set(vouchers.map(x=>x.entityId));
   const eventsByRef=new Map<string,typeof actions>();
   for(const event of actions)if(event.entityId){const current=eventsByRef.get(event.entityId)||[];current.push(event);eventsByRef.set(event.entityId,current);}
   const result=orders.map(o=>{
    const data=jsonData(o.afterData),reference=o.entityId||"",events=eventsByRef.get(reference)||[];
    const status=cartStatus(events),paymentStatus=cartPaymentStatus(events);
    const latestMessage=events.find(e=>e.action===CART_MESSAGE);
    const lastRead=events.find(e=>e.action===CART_VIEWED);
    const clientDocument=events.find(e=>e.action===CART_DOCUMENT&&asRecord(e.afterData).from==="CUSTOMER");
    const newMessage=!!latestMessage&&asRecord(latestMessage.afterData).from==="ADMIN"&&(!lastRead||lastRead.createdAt<latestMessage.createdAt)&&(!clientDocument||clientDocument.createdAt<latestMessage.createdAt);
    return {reference,amountSar:data.amountSar,rows:data.rows,createdAt:o.createdAt,status,paymentStatus,needsAttention:status==="DOCUMENTS_REQUESTED"||paymentStatus===REJECTED||newMessage,hasNewMessage:newMessage,hasVoucher:voucherRefs.has(reference)};
   });
   return NextResponse.json({success:true,orders:result},{headers:{"Cache-Control":"private, no-store"}});
  }
  const reference=req.nextUrl.searchParams.get("reference");
  if(reference){
   const order=await orderFor(reference,session.user.id);
   if(!order)return fail("طلب السداد غير موجود.",404);
   const event=await lastEvent(reference),details=jsonData(order.afterData);
   return NextResponse.json({success:true,banks,order:{reference,amountSar:details.amountSar,bankAccountId:details.bankAccountId,status:event?.action||CREATED}},{headers:{"Cache-Control":"private, no-store"}});
  }
  return NextResponse.json({success:true,banks},{headers:{"Cache-Control":"private, no-store"}});
 }catch(error){console.error("Cart bank account read failed",error);return fail("تعذر تحميل الحسابات البنكية مؤقتاً.",503);}
}
export async function POST(req:NextRequest){
 const session=await getCurrentSession();
 if(!session||session.user.status!=="ACTIVE")return fail("سجّل الدخول لإكمال الطلب.",401);
 const type=req.headers.get("content-type")||"";
 if(type.includes("multipart/form-data")){
  let pathname:string|null=null;
  try{
   const data=await req.formData(),reference=String(data.get("reference")||""),bankId=String(data.get("bankAccountId")||"");
   if(!/^CART-[0-9a-f-]{36}$/.test(reference))return fail("مرجع الطلب غير صحيح.");
   const order=await orderFor(reference,session.user.id);
   if(!order)return fail("طلب السداد غير موجود.",404);
   const state=await lastEvent(reference);
   if(state&&state.action!==REJECTED)return fail("الإيصال مسجل بالفعل أو تمت مراجعته.",409);
   const orderDetails=jsonData(order.afterData);
   if(orderDetails.bankAccountId!==bankId)return fail("الحساب البنكي لا يطابق الطلب المسجل.");
   const bank=await prisma.bankTransferAccount.findFirst({where:{id:bankId,active:true},select:{id:true}});
   if(!bank)return fail("الحساب البنكي غير متاح حالياً.");
   const file=data.get("file");
   if(!(file instanceof File)||file.size<100||file.size>5*1024*1024)return fail("أرفق إثبات تحويل حتى 5 ميجابايت.");
   const ext=file.type==="application/pdf"?"pdf":file.type==="image/jpeg"?"jpg":file.type==="image/png"?"png":file.type==="image/webp"?"webp":null;
   if(!ext)return fail("ارفع PDF أو JPG أو PNG أو WebP.");
   const bytes=new Uint8Array(await file.arrayBuffer());
   const pdf=ext==="pdf"&&String.fromCharCode(...bytes.slice(0,5))==="%PDF-";
   const jpg=ext==="jpg"&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
   const png=ext==="png"&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
   const webp=ext==="webp"&&String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";
   if(!(pdf||jpg||png||webp))return fail("صيغة الملف لا تطابق محتواه.");
   pathname=`cart-receipts/${session.user.id}/${reference}/${randomUUID()}.${ext}`;
   await put(pathname,Buffer.from(bytes),{access:"private",contentType:file.type,addRandomSuffix:false});
   await prisma.auditLog.create({data:{userId:session.user.id,entityType:TYPE,entityId:reference,action:SUBMITTED,afterData:{pathname,contentType:file.type,size:file.size,bankAccountId:bankId}}});
   // Receipt is saved before any external email attempt. Never undo a valid payment claim on mail failure.
   try{
    const user=await prisma.user.findUnique({where:{id:session.user.id},select:{firstName:true,lastName:true}});
    const savedRows=Array.isArray(orderDetails.rows)?orderDetails.rows:[];
    const title=savedRows.map(r=>String(jsonData(r).title||"خدمة")).join("، ");
    await sendCartAdminMail({reference,name:[user?.firstName,user?.lastName].filter(Boolean).join(" ")||"عميل أريس لوب",title,amountSar:Number(orderDetails.amountSar||0),type:"RECEIPT"});
    await prisma.auditLog.create({data:{entityType:TYPE,entityId:reference,action:"CART_RECEIPT_EMAIL_SENT",afterData:{receiptPath:pathname}}});
   }catch(emailError){
    console.error("Cart receipt administrator email failed",emailError);
    await prisma.auditLog.create({data:{entityType:TYPE,entityId:reference,action:"CART_RECEIPT_EMAIL_FAILED",afterData:{receiptPath:pathname}}}).catch(()=>{});
   }

   return NextResponse.json({success:true,reference,status:"PENDING_REVIEW",message:"تم تسجيل إثبات التحويل؛ ستراجعه الإدارة قبل تأكيد استلام المبلغ."},{headers:{"Cache-Control":"private, no-store"}});
  }catch(error){console.error("Cart bank receipt submission failed",error);if(pathname){const {del}=await import("@vercel/blob");await del(pathname).catch(()=>{});}return fail("تعذر حفظ إثبات التحويل بأمان. حاول مرة أخرى.",503);}
 }
 try{
  const body=await req.json().catch(()=>null);
  if(body?.action!=="CREATE")return fail("إجراء غير مدعوم.");
  const count=await prisma.auditLog.count({where:{entityType:TYPE,action:CREATED,userId:session.user.id,createdAt:{gte:new Date(Date.now()-60*60*1000)}}});
  if(count>=6)return fail("تم تقديم عدة طلبات خلال الساعة؛ راجع الطلب السابق أولاً.",429);
  const bankId=typeof body.bankAccountId==="string"?body.bankAccountId:"";
  const bank=await prisma.bankTransferAccount.findFirst({where:{id:bankId,active:true},select:{id:true}});
  if(!bank)return fail("اختر حساباً بنكياً معتمداً.");
  const pricing=await calculateCartTotals(body.items,body.couponCode,session.user.id);
  if(pricing.amountSar<=0)return fail("الإجمالي صفر؛ يحتاج الطلب إلى معالجة منفصلة.");
  if(typeof body.expectedTotalSar!=="number"||Math.abs(body.expectedTotalSar-pricing.amountSar)>0.009)
   return NextResponse.json({success:false,code:"PRICE_CHANGED",amountSar:pricing.amountSar,message:"تغيّر السعر أو قيمة الخصم. راجع المبلغ الجديد قبل إنشاء الطلب."},{status:409,headers:{"Cache-Control":"private, no-store"}});
  const reference="CART-"+randomUUID();
  await prisma.auditLog.create({data:{userId:session.user.id,entityType:TYPE,entityId:reference,action:CREATED,afterData:{...pricing,reference,bankAccountId:bankId,createdAt:new Date().toISOString()}}});
  return NextResponse.json({success:true,reference,amountSar:pricing.amountSar,status:"AWAITING_TRANSFER",message:"تم إنشاء مرجع التحويل؛ حوّل المبلغ إلى الحساب المحدد ثم أرفق الإيصال."},{status:201,headers:{"Cache-Control":"private, no-store"}});
 }catch(error){const message=error instanceof Error?error.message:"تعذر تسجيل طلب السداد."; if(message.includes("تعذر")||message.includes("غير صالحة")||message.includes("الكوبون")||message.includes("مستندات")||message.includes("الخدمة")||message.includes("خدمات")||message.includes("الرخصة")||message.includes("السلة")||message.includes("الكمية")||message.includes("صفر")||message.includes("طلب"))return fail(message);console.error("Cart bank checkout failed",error);return fail("تعذر تسجيل الطلب الآن، حاول مرة أخرى.",503);}
}
