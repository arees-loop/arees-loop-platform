"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import PaymentProviderLogo from "@/app/components/PaymentProviderLogo";
type CartItem={serviceId:string;quantity:number;itemType?:"DRIVING_LICENSE";application?:Record<string,unknown>};
type Bank={id:string;bankName:string;beneficiaryName:string;iban:string;note:string};
type Order={reference:string;amountSar:number;bankAccountId:string;status:string};
type Props={items:CartItem[];couponCode:string;total:number;pointsDiscount:number};
export default function CartBankCheckout({items,couponCode,total,pointsDiscount}:Props){
 const [method,setMethod]=useState<"BANK"|"CARD">("BANK");
 const [banks,setBanks]=useState<Bank[]>([]);
 const [bankId,setBankId]=useState("");
 const [order,setOrder]=useState<Order|null>(null);
 const [file,setFile]=useState<File|null>(null);
 const [voucherAvailable,setVoucherAvailable]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [needsLogin,setNeedsLogin]=useState(false);
 const [cardEnabled,setCardEnabled]=useState(false);
 const [cardReference,setCardReference]=useState("");
 const [cardStatus,setCardStatus]=useState("");
 const [installmentInfo,setInstallmentInfo]=useState<{tamara:boolean;tabby:boolean}>({tamara:false,tabby:false});
 useEffect(()=>{
  const controller=new AbortController();
  const timer=window.setTimeout(()=>{
   fetch("/api/payments/installments",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({items,couponCode}),signal:controller.signal})
    .then(r=>r.json()).then(d=>{if(!controller.signal.aborted)setInstallmentInfo({tamara:d.tamara===true,tabby:d.tabby===true});})
    .catch(()=>{if(!controller.signal.aborted)setInstallmentInfo({tamara:false,tabby:false});});
  },250);
  return()=>{window.clearTimeout(timer);controller.abort();};
 },[items,couponCode]);
 const [tamaraTestReference,setTamaraTestReference]=useState("");
 const [tamaraStatus,setTamaraStatus]=useState("");
 useEffect(()=>{
  if(!order)return;
  let alive=true;
  fetch("/api/payments/installments?reference="+encodeURIComponent(order.reference),{cache:"no-store",credentials:"include"})
   .then(r=>r.json()).then(d=>{if(alive)setTamaraTestReference(d.tamaraSandboxTestAvailable===true?order.reference:"");}).catch(()=>{});
  return()=>{alive=false;};
 },[order]);
 async function startTamaraTest(){
  if(!order)return;
  setBusy(true);setError("");
  try{
   const r=await fetch("/api/payments/tamara/session",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference:order.reference})});
   const d=await r.json();if(!r.ok||typeof d.checkoutUrl!=="string")throw Error("تعذر بدء اختبار تمارا.");
   window.location.assign(d.checkoutUrl);
  }catch(e){setError(e instanceof Error?e.message:"تعذر بدء الاختبار.");}finally{setBusy(false);}
 }
 async function checkTamaraTest(){
  if(!order)return;
  setBusy(true);setError("");
  try{
   const r=await fetch("/api/payments/tamara/status",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference:order.reference})});
   const d=await r.json();if(!r.ok)throw Error("تعذر التحقق من اختبار تمارا.");
   setTamaraStatus(d.status);
  }catch(e){setError(e instanceof Error?e.message:"تعذر التحقق من الاختبار.");}finally{setBusy(false);}
 }

 useEffect(()=>{fetch("/api/payments/neoleap/readiness",{cache:"no-store"}).then(r=>r.json()).then(x=>setCardEnabled(x.available===true)).catch(()=>{});},[]);
 async function startCard(){
  if(!order)return;
  setBusy(true);setError("");
  try{const r=await fetch("/api/payments/neoleap/session",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"include",body:JSON.stringify({reference:order.reference})});const x=await r.json();if(!r.ok||typeof x.checkoutUrl!=="string")throw Error(x.message||"تعذر بدء الدفع الإلكتروني.");setCardReference(order.reference);window.location.assign(x.checkoutUrl);}catch(e){setError(e instanceof Error?e.message:"تعذر بدء الدفع الإلكتروني.");}finally{setBusy(false);}
 }
 async function checkCard(){
  const reference=cardReference||order?.reference;if(!reference)return;
  setBusy(true);setError("");try{const r=await fetch("/api/payments/neoleap/reconcile",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference})});const x=await r.json();if(!r.ok&&r.status!==202)throw Error("تعذر التحقق من السداد.");setCardStatus(x.status||"PENDING");if(x.status==="PAID")setOrder(v=>v?{...v,status:"CART_BANK_VERIFIED"}:v);}catch(e){setError(e instanceof Error?e.message:"تعذر التحقق من السداد.");}finally{setBusy(false);}
 }

 useEffect(()=>{
  let alive=true;
  fetch("/api/cart/bank-checkout",{credentials:"include",cache:"no-store"}).then(async r=>{
   const d=await r.json();if(r.status===401){if(alive)setNeedsLogin(true);return;}if(!r.ok)throw Error(d.message||"تعذر تحميل الحسابات.");
   if(alive){setBanks(d.banks||[]);setBankId((d.banks||[])[0]?.id||"");}
  }).catch(e=>{if(alive)setError(e instanceof Error?e.message:"تعذر تحميل الحسابات.");});
  return()=>{alive=false;};
 },[]);
 useEffect(()=>{
  const reference=new URLSearchParams(window.location.search).get("reference")||localStorage.getItem("arees-loop-cart-bank-reference");
  if(!reference)return;
  let alive=true;
  fetch("/api/cart/bank-checkout?reference="+encodeURIComponent(reference),{cache:"no-store",credentials:"include"}).then(async r=>{
   const d=await r.json();if(!r.ok||!d.success){if(r.status===404||r.status===401)localStorage.removeItem("arees-loop-cart-bank-reference");return;}
   if(alive){setOrder(d.order);setBankId(d.order.bankAccountId);setMethod("BANK");localStorage.setItem("arees-loop-cart-bank-reference",reference);}
  }).catch(()=>{});return()=>{alive=false};
 },[]);
 useEffect(()=>{
  if(!order||order.status!=="CART_BANK_VERIFIED")return;
  fetch("/api/cart/service-voucher?reference="+encodeURIComponent(order.reference),{credentials:"include",cache:"no-store"}).then(async r=>{
   const d=await r.json();if(r.ok&&d.success)setVoucherAvailable(!!d.available);
  }).catch(()=>{});
 },[order]);
 const bank=banks.find(x=>x.id===(order?.bankAccountId||bankId))||null;
 const money=(n:number)=>n.toLocaleString("ar-SA",{minimumFractionDigits:2,maximumFractionDigits:2})+" ر.س";
 async function createOrder(){
  setError("");setNotice("");setBusy(true);
  try{
   const r=await fetch("/api/cart/bank-checkout",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"CREATE",items,couponCode,bankAccountId:bankId,expectedTotalSar:total})});
   const d=await r.json();if(!r.ok)throw Error(d.message||"تعذر إنشاء طلب التحويل.");
   setOrder({reference:d.reference,amountSar:Number(d.amountSar),bankAccountId:bankId,status:"AWAITING_TRANSFER"});
   localStorage.setItem("arees-loop-cart-bank-reference",d.reference);
   setNotice(d.message);
  }catch(e){setError(e instanceof Error?e.message:"تعذر إنشاء الطلب.");}
  finally{setBusy(false);}
 }
 async function submitReceipt(){
  if(!file||!order)return;
  setError("");setNotice("");setBusy(true);
  try{
   const data=new FormData();data.set("reference",order.reference);data.set("bankAccountId",order.bankAccountId);data.set("file",file);
   const r=await fetch("/api/cart/bank-checkout",{method:"POST",body:data,credentials:"include"});
   const d=await r.json();if(!r.ok)throw Error(d.message||"تعذر إرسال الإثبات.");
   setOrder({...order,status:"PENDING_REVIEW"});setFile(null);setNotice(d.message);localStorage.removeItem("arees-loop-cart-bank-reference");const completedIds=new Set(items.map(item=>item.serviceId));try{const current=JSON.parse(localStorage.getItem("arees-loop-cart-v1")||"[]");if(Array.isArray(current)){localStorage.setItem("arees-loop-cart-v1",JSON.stringify(current.filter((item:{serviceId?:string})=>!completedIds.has(item.serviceId||""))));window.dispatchEvent(new Event("arees-cart-updated"));}}catch{}window.location.assign("/my-requests?reference="+encodeURIComponent(order.reference));
  }catch(e){setError(e instanceof Error?e.message:"تعذر رفع الإيصال.");}
  finally{setBusy(false);}
 }
 return <section aria-label="طرق السداد" className="mt-5 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF7] p-5 text-[#0D3B34]">
  <h3 className="text-lg font-black">طرق السداد</h3>
  <p className="mt-1 text-xs text-[#66796F]">اختر وسيلة الدفع المناسبة لسلتك.</p>
  {items.some(x=>x.itemType==="DRIVING_LICENSE")&&<p className="mt-2 rounded-lg bg-[#FFF7DF] p-3 text-xs leading-6">لسداد الرخصة الدولية يلزم أولاً إرسال نموذج الرخصة ورفع الجواز والرخصة المحلية والصورة الشخصية من <Link href="/my-requests" className="font-black underline">متابعة الطلبات</Link>. يتم التحقق من المرفقات في الخادم قبل إنشاء مرجع التحويل.</p>}
  {needsLogin&&<div className="mt-3 rounded-xl border border-[#D4AF37]/40 bg-white p-4 text-sm"><p>سجّل الدخول لإظهار الحساب البنكي المعتمد وإنشاء مرجع تحويل خاص بك.</p><Link href="/login?next=%2Fcart" className="mt-2 inline-block rounded-lg bg-[#0D3B34] px-4 py-2 font-bold text-white">تسجيل الدخول وإكمال السداد</Link></div>}
  <div className="mt-4 grid gap-2 sm:grid-cols-2">
   <button type="button" disabled={!!order} onClick={()=>setMethod("BANK")} aria-pressed={method==="BANK"} className={`rounded-xl border px-4 py-3 text-right text-sm font-bold transition ${method==="BANK"?"border-[#B9974A] bg-[#FFF2CA]":"border-[#DED5BE] bg-white"}`}>🏦 التحويل البنكي</button>
   <button type="button" disabled={!!order} onClick={()=>setMethod("CARD")} aria-pressed={method==="CARD"} className={`rounded-xl border px-4 py-3 text-right text-sm font-bold transition ${method==="CARD"?"border-[#B9974A] bg-[#FFF2CA]":"border-[#DED5BE] bg-white"}`}>💳 الدفع الإلكتروني والتقسيط <span className="mr-2 rounded-full bg-[#F3E2B0] px-2 py-0.5 text-[10px] text-[#8A6521]">{cardEnabled?"اختبار":"قريباً"}</span></button>
  </div>
  {!order&&!cardEnabled&&<div className="mt-4 rounded-xl border bg-white p-4 text-xs leading-7"><p>الدفع الإلكتروني والتقسيط سيُفعّلان فقط بعد استكمال التعاقد والتكامل مع مزود الخدمة. الخيارات المعروضة أدناه معلوماتية وغير قابلة للسداد حالياً.</p><div className="mt-3 flex flex-wrap gap-2">{["مدى","Visa","Mastercard","Apple Pay","stc pay"].map(p=><span key={p} className="rounded-lg border border-[#D4AF37]/30 px-2 py-1 font-bold">{p} · قريباً</span>)}</div><p className="mt-3 font-bold">شعارات شركات التقسيط المخطط دعمها — ليست متاحة للدفع حالياً</p><div className="mt-2 flex flex-wrap items-center gap-2">{["tabby","tamara","emkan","mispay","madfu"].filter(id=>id==="tabby"?installmentInfo.tabby:id==="tamara"?installmentInfo.tamara:true).map(id=><div key={id} className="rounded-lg border border-[#D4AF37]/20 bg-white px-1"><PaymentProviderLogo providerId={id}/></div>)}</div></div>}
  {order&&tamaraTestReference===order.reference&&method==="CARD"&&<div className="mt-4 rounded-xl border bg-white p-4 text-sm">
   <p>اختبار تمارا المعزول لحساب الاختبار فقط</p>
   <div className="mt-3 flex flex-wrap gap-2">
    <button type="button" disabled={busy} onClick={()=>void startTamaraTest()} className="rounded-lg bg-[#0D3B34] px-4 py-2 text-white">بدء جلسة تمارا التجريبية</button>
    <button type="button" disabled={busy} onClick={()=>void checkTamaraTest()} className="rounded-lg border px-4 py-2">التحقق من الحالة</button>
   </div>{tamaraStatus&&<p role="status">{tamaraStatus}</p>}
  </div>}
  {cardEnabled&&method==="CARD"&&<div className="mt-4 rounded-xl border p-4 text-sm"><p>الدفع الإلكتروني في وضع الاختبار فقط. أنشئ مرجع الطلب أولاً، ثم انتقل لصفحة البنك.</p>{order?<div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>void startCard()} className="rounded-lg bg-[#0D3B34] px-4 py-2 text-white">الانتقال للدفع التجريبي</button><button type="button" disabled={busy} onClick={()=>void checkCard()} className="rounded-lg border px-4 py-2">التحقق من نتيجة الدفع</button>{cardStatus&&<span role="status">{cardStatus}</span>}</div>:<p className="mt-2">اختر التحويل البنكي مؤقتاً لإنشاء مرجع طلب محفوظ، ثم عد إلى الدفع الإلكتروني.</p>}</div>}
  {(method==="BANK"||!order)&&<div className="mt-4 space-y-3">
   {!order&&banks.length>1&&<label className="block text-sm font-bold">الحساب المعتمد<select className="mt-2 w-full rounded-xl border p-3" value={bankId} onChange={e=>setBankId(e.target.value)}>{banks.map(b=><option key={b.id} value={b.id}>{b.bankName} — {b.iban.slice(-6)}</option>)}</select></label>}
   {bank?<div className="rounded-xl border border-[#D4AF37]/30 bg-white p-4 text-sm leading-8">
    <p className="font-black">البنك: {bank.bankName}</p><p>المستفيد: {bank.beneficiaryName}</p>
    <p dir="ltr" className="break-all text-left font-mono font-bold">{bank.iban}</p>
    <button type="button" onClick={()=>void navigator.clipboard.writeText(bank.iban)} className="mt-1 rounded-lg border px-3 py-1 text-xs">نسخ الآيبان</button>
    {bank.note&&<p className="mt-2 whitespace-pre-wrap rounded-lg bg-[#FFF8E6] px-3 py-2 text-xs">{bank.note}</p>}
   </div>:<p className="rounded-xl border border-[#E6C77C] bg-[#FFF8EA] p-3 text-xs">{error||(needsLogin?"سجّل الدخول لعرض الحساب البنكي.":"لا توجد حسابات بنكية مفعّلة للسداد حالياً. يُرجى التواصل مع فريق أريس.")}</p>}
   {order?<div className="space-y-3 rounded-xl border border-[#D4AF37]/30 bg-white p-4">
    <p className="text-sm font-bold">مرجع التحويل: <span dir="ltr">{order.reference}</span></p>
    <p className="font-black">المبلغ المطلوب: {money(order.amountSar)}</p>
    <div className="flex flex-wrap gap-2">
     {order.status==="CART_BANK_VERIFIED"&&<a href={"/cart/documents/invoice?reference="+encodeURIComponent(order.reference)} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-[#D4AF37] px-3 py-2 text-xs font-bold">الفاتورة بعد السداد</a>}
     {voucherAvailable&&<a href={"/api/cart/service-voucher?download=true&reference="+encodeURIComponent(order.reference)} className="rounded-lg border border-[#D4AF37] px-3 py-2 text-xs font-bold">تنزيل الفاوتشر / ملف الخدمة</a>}
    </div>
    {order.status==="PENDING_REVIEW"||order.status==="CART_BANK_RECEIPT_SUBMITTED"?<p role="status" className="rounded-lg bg-[#EFF8F0] p-3 text-sm text-[#1B663A]">تم تسجيل الإيصال، والتحويل بانتظار مراجعة الإدارة. لا يعتبر السداد مؤكداً بعد.</p>:order.status==="CART_BANK_VERIFIED"?<p role="status" className="rounded-lg bg-[#EFF8F0] p-3 text-sm text-[#1B663A]">تم التحقق من التحويل بواسطة الإدارة. ستُتابع معالجة الخدمة.</p>:<>
     <label className="block text-xs font-bold">إثبات التحويل (صورة أو PDF)<input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="mt-2 block w-full rounded-lg border p-3 text-sm" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
     <button type="button" disabled={!file||busy} onClick={()=>void submitReceipt()} className="rounded-xl bg-[#0D3B34] px-5 py-3 text-sm font-black text-white disabled:opacity-40">{busy?"جارٍ رفع الإيصال":"إرسال إثبات التحويل للإدارة"}</button>
    </>}
   <button type="button" onClick={()=>{localStorage.removeItem("arees-loop-cart-bank-reference");setOrder(null);setNotice("");setError("");}} className="mt-3 rounded-lg border border-[#D4AF37]/40 px-3 py-2 text-xs font-bold">بدء طلب جديد دون حذف الطلب السابق</button>
   </div>:<div>
    <p className="mb-2 text-sm font-bold">الإجمالي بعد الخصم: {money(total)}</p>
    {pointsDiscount>0&&<p className="mb-2 text-xs text-[#986A19]">استخدام نقاط المكافآت مع التحويل غير مفعل؛ ألغِ خيار النقاط لإكمال السداد البنكي.</p>}
    <button type="button" disabled={busy||needsLogin||!bank||total<=0||pointsDiscount>0} onClick={()=>void createOrder()} className="rounded-xl bg-[#0D3B34] px-5 py-3 text-sm font-black text-white disabled:opacity-40">{busy?"جارٍ تسجيل الطلب":"اعتماد الإجمالي وإنشاء مرجع التحويل"}</button>
   </div>}
  </div>}
  {error&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
  {notice&&<p role="status" className="mt-3 rounded-lg bg-[#EFF8F0] p-3 text-xs text-[#165934]">{notice}</p>}
 </section>;
}
