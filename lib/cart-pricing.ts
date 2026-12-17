import { prisma } from "@/lib/prisma";
const round = (n:number) => Math.round((n+Number.EPSILON)*100)/100;
type Row={serviceId:string;quantity:number;itemType?:"DRIVING_LICENSE";application?:Record<string,unknown>};
const jsonData = (x:unknown):Record<string,unknown> => x && typeof x === "object" && !Array.isArray(x) ? x as Record<string,unknown> : {};
export async function calculateCartTotals(items:unknown,couponRaw:unknown,userId:string){
 if(!Array.isArray(items)||items.length<1||items.length>12) throw Error("السلة غير صالحة أو تتجاوز 12 خدمة.");
 const rows:Row[]=[];
 for(const x of items){
  const v=jsonData(x),serviceId=v.serviceId,quantity=v.quantity;
  if(typeof serviceId!=="string"||serviceId.length>120||typeof quantity!=="number"||!Number.isInteger(quantity)||quantity<1||Number(quantity)>20) throw Error("الكمية أو الخدمة غير صالحة.");
  rows.push({serviceId,quantity:Number(quantity),itemType:v.itemType==="DRIVING_LICENSE"?"DRIVING_LICENSE":undefined,application:jsonData(v.application)});
 }
 if(new Set(rows.map(r=>r.serviceId)).size!==rows.length)throw Error("توجد خدمات مكررة في السلة.");
 const services=rows.filter(r=>r.itemType!=="DRIVING_LICENSE");
 const found=services.length?await prisma.service.findMany({where:{id:{in:services.map(r=>r.serviceId)},status:"PUBLISHED"},select:{id:true,nameAr:true,finalPrice:true,partnerId:true,category:true}}):[];
 if(found.length!==services.length)throw Error("إحدى الخدمات تغيرت أو لم تعد متاحة؛ حدّث السلة.");
 let licensePrice=0;
 const licenses=rows.filter(r=>r.itemType==="DRIVING_LICENSE");
 let linkedRequest:{id:string;reference:string}|null=null;
 if(licenses.length){
  if(licenses.length!==1||licenses[0].quantity!==1||licenses[0].serviceId!=="international-driving-license-1")throw Error("طلب الرخصة يجب أن يكون طلباً واحداً لكل سلة.");
  // Production checkout requires an existing completed travel request.
  // The live release has no private IDP document table; never infer upload completion.
  linkedRequest=await prisma.transportRequest.findFirst({
   where:{userId,kind:"DRIVING_LICENSE",createdAt:{gte:new Date(Date.now()-30*24*60*60*1000)}},
   orderBy:{createdAt:"desc"},select:{id:true,reference:true}
  });
  if(!linkedRequest)throw Error("أكمل وأرسل نموذج الرخصة من صفحة الخدمة قبل الدفع.");
  const attachments=await prisma.transportRequestEvent.findMany({
   where:{requestId:linkedRequest.id,action:"CUSTOMER_ATTACHMENT_UPLOADED"},take:30,
   orderBy:{createdAt:"desc"},select:{details:true}
  });
  const labels=attachments.map(x=>jsonData(x.details)).filter(d=>d.purpose==="DOCUMENT")
   .map(d=>typeof d.label==="string"?d.label:"");
  if(![/جواز|passport/i,/رخصة|licen[sc]e/i,/شخصية|portrait|personal photo/i].every(p=>labels.some(x=>p.test(x))))
    throw Error("قبل سداد الرخصة أرفق 3 صور من متابعة الطلب: جواز السفر، الرخصة المحلية، والصورة الشخصية بخلفية بيضاء.");
  const now=new Date();
  const offer=await prisma.transportOffer.findFirst({where:{kind:"DRIVING_LICENSE",isVisible:true,deletedAt:null,AND:[{OR:[{startsAt:null},{startsAt:{lte:now}}]},{OR:[{endsAt:null},{endsAt:{gte:now}}]}]},orderBy:[{sortOrder:"asc"},{createdAt:"desc"}],select:{amountSar:true,operationStatus:true}});
  if(offer?.operationStatus==="SOLD_OUT")throw Error("عرض الرخصة غير متاح حالياً.");
  licensePrice=offer?.amountSar===null||!offer?199:Number(offer.amountSar);
  if(!Number.isFinite(licensePrice)||licensePrice<=0)throw Error("تعذر تحديد سعر الرخصة الحالي.");
 }
 const savedRows=rows.map(r=>{
  if(r.itemType==="DRIVING_LICENSE"){
   return {itemType:"DRIVING_LICENSE",serviceId:r.serviceId,title:"رخصة القيادة الدولية",
    quantity:1,unitPriceSar:licensePrice,application:{licenseRequestReference:linkedRequest?.reference||""}};
  }
  const s=found.find(x=>x.id===r.serviceId)!;
  return {itemType:"SERVICE",serviceId:r.serviceId,title:s.nameAr,quantity:r.quantity,unitPriceSar:Number(s.finalPrice),partnerId:s.partnerId};
 });
 const total=round(savedRows.reduce((n,r)=>n+r.unitPriceSar*r.quantity,0));
 if(!Number.isFinite(total)||total<=0||total>100000)throw Error("قيمة السلة غير صالحة.");
 const code=typeof couponRaw==="string"?couponRaw.trim().toUpperCase():"";
 let discount=0;
 if(code){
  if(licenses.length||services.length!==1)throw Error("الكوبون في السلة المختلطة أو الرخصة غير متاح حتى اكتمال دعم الخصم.");
  const c=await prisma.coupon.findUnique({where:{code}});
  const svc=found[0],now=new Date();
  if(!c||!c.isActive||(c.startsAt&&c.startsAt>now)||(c.expiresAt&&c.expiresAt<now)||(c.maxUses!==null&&c.usedCount>=c.maxUses))throw Error("الكوبون غير صالح أو انتهت صلاحيته.");
  const anchor=c.serviceId?await prisma.service.findUnique({where:{id:c.serviceId},select:{partnerId:true}}):null;
  if(c.serviceId!==null&&c.serviceId!==svc.id&&!(anchor?.partnerId===svc.partnerId&&(!c.category||c.category===svc.category)))throw Error("الكوبون غير مخصص لهذه الخدمة.");
  if(c.category&&c.category!==svc.category)throw Error("الكوبون غير صالح لتصنيف الخدمة.");
  if(c.minOrderAmount!==null&&total<Number(c.minOrderAmount))throw Error("الحد الأدنى للكوبون غير مستوفى.");
  if(c.maxUsesPerUser!==null){
   const used=await prisma.couponRedemption.count({where:{couponId:c.id,userId}});
   if(used>=c.maxUsesPerUser)throw Error("تم استنفاد عدد استخدامات الكوبون لهذا الحساب.");
  }
  discount=round(Math.min(total,c.discountType==="PERCENTAGE"?total*Number(c.discountValue)/100:Number(c.discountValue),c.maxDiscountAmount===null?total:Number(c.maxDiscountAmount)));
 }
 return {rows:savedRows,total,discount,amountSar:round(total-discount),coupon:code||null};
}
