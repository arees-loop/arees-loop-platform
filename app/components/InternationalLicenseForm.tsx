"use client";
import {storeCustomerClaim} from "@/lib/customer-request-claims";
import Link from "next/link";
import {useState,type FormEvent} from "react";

type Slot="PASSPORT"|"LOCAL_LICENSE"|"PORTRAIT";
function LicenseShare({title}:{title:string}){
 const [message,setMessage]=useState("");
 async function share(){
  setMessage("");
  const url=new URL("/international-driving-license",window.location.origin).href;
  if(navigator.share){
   try{await navigator.share({title,url});return;}
   catch(error){if(error instanceof Error&&error.name==="AbortError")return;}
  }
  try{await navigator.clipboard.writeText(url);setMessage("تم نسخ رابط العرض");}
  catch{window.prompt("انسخ رابط العرض",url);}
 }
 return <div className="flex items-center gap-2">
  <span role="status" className="text-xs">{message}</span>
  <button type="button" aria-label="مشاركة العرض" title="مشاركة العرض" onClick={share}
    className="grid size-10 shrink-0 place-items-center rounded-full text-[#E7C779] hover:bg-white/10 focus-visible:outline-2">
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
      <path d="M8.6 10.5 15.4 6.5M8.6 13.5 15.4 17.5"/>
    </svg>
  </button>
 </div>;
}

const requiredDocuments:{slot:Slot;title:string;hint:string}[]=[
 {slot:"PASSPORT",title:"صورة جواز السفر",hint:"صفحة بيانات الجواز كاملة وواضحة"},
 {slot:"LOCAL_LICENSE",title:"صورة رخصة القيادة المحلية السارية",hint:"الوجه الأمامي للرخصة أو المستند الذي يحتوي بياناتها"},
 {slot:"PORTRAIT",title:"صورة شخصية بخلفية بيضاء",hint:"صورة حديثة وواضحة بخلفية بيضاء"}
];
const field="w-full min-w-0 rounded-xl border border-[#D4AF37]/40 bg-[#FFFEFA] px-4 py-3 text-sm text-[#123D35] outline-[#AD8B3B] focus:ring-2 focus:ring-[#D4AF37]/35";
const label="flex min-w-0 flex-col gap-2 text-sm font-bold text-[#123D35]";
const codes=[["966","السعودية +966"],["249","السودان +249"],["20","مصر +20"],["971","الإمارات +971"],["974","قطر +974"],["965","الكويت +965"],["973","البحرين +973"],["968","عُمان +968"],["1","أمريكا/كندا +1"],["44","بريطانيا +44"],["other","دولة أخرى"]];
const today=new Date().toISOString().slice(0,10);
const fileAllowed=["image/jpeg","image/png","image/webp","application/pdf"];

export default function InternationalLicenseForm({offer,priceUnavailable}:{priceUnavailable?:boolean;offer?:{title:string;description:string|null;bannerUrl:string|null;price:number;terms:string}|null}){
 const [name,setName]=useState(""),[nationality,setNationality]=useState(""),[residence,setResidence]=useState(""),[destination,setDestination]=useState(""),[countryCode,setCountryCode]=useState("966"),[customCode,setCustomCode]=useState(""),[phone,setPhone]=useState(""),[email,setEmail]=useState("");
 const [travelDate,setTravelDate]=useState(""),[height,setHeight]=useState(""),[eyeColor,setEyeColor]=useState(""),[licenseValidUntil,setLicenseValidUntil]=useState(""),[deliveryAddress,setDeliveryAddress]=useState(""),[deliveryLink,setDeliveryLink]=useState(""),[notes,setNotes]=useState("");
 const [files,setFiles]=useState<Record<Slot,File|null>>({PASSPORT:null,LOCAL_LICENSE:null,PORTRAIT:null});
 const [claim,setClaim]=useState("");
 const [guest,setGuest]=useState(false);
 const [uploaded,setUploaded]=useState<Slot[]>([]),[reference,setReference]=useState(""),[claimSaved,setClaimSaved]=useState(true);
 const [busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const pick=(slot:Slot,file:File|null)=>{if(busy||uploaded.includes(slot))return;setFiles(old=>({...old,[slot]:file}));};
 const payloadNotes=()=>{
  const summary=[
   "طلب رخصة قيادة دولية — نموذج الرخصة المعتمد",
   "الجنسية: "+nationality.trim(),"بلد الإقامة: "+residence.trim(),
   "الدولة المقصودة: "+destination.trim(),
   "الطول: "+height.trim()+" سم","لون العين: "+eyeColor.trim(),
   "انتهاء الرخصة المحلية: "+licenseValidUntil,
   "عنوان التوصيل: "+deliveryAddress.trim(),
   "موقع التوصيل: "+deliveryLink.trim(),
   "مستندات مطلوبة: جواز سفر، رخصة محلية، صورة بخلفية بيضاء",
   ...(notes.trim()?["ملاحظات: "+notes.trim()]:[])
  ].join("\n");
  return summary;
 };
 async function send(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy||sent)return;
  setBusy(true);setError("");setNotice("");
  try{
   if(!/^https:\/\//i.test(deliveryLink.trim()))throw Error("أدخل رابط موقع التوصيل الصحيح من الخرائط.");
   for(const item of requiredDocuments){
    const f=files[item.slot];
    if(!f)throw Error("الرجاء إرفاق "+item.title);
    if(!fileAllowed.includes(f.type)||f.size===0||f.size>5*1024*1024)throw Error("ملف "+item.title+" يجب أن يكون PDF أو JPG أو PNG أو WebP وبحجم حتى 5 ميجابايت.");
   }
   const summary=payloadNotes();
   if(summary.length>1200)throw Error("الملاحظات طويلة؛ اختصرها ثم أعد الإرسال.");
   let ref=reference,token=claim;
   if(!ref){
    const response=await fetch("/api/transport/requests",{
     method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},
     body:JSON.stringify({
      kind:"DRIVING_LICENSE",customerName:name.trim(),customerEmail:email.trim(),
      countryCode:countryCode==="other"?customCode:countryCode,
      phone:phone.replace(/[^0-9]/g,""),
      origin:residence.trim(),destination:destination.trim(),travelDate,
      tripType:"ONE_WAY",adults:1,children:0,infants:0,notes:summary
     })
    });
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result?.success||!result?.data?.reference)throw Error(result?.message||"لم يتم إنشاء الطلب. أعد المحاولة.");
    ref=result.data.reference;
    token=result.data.trackingToken;
    setClaim(token);
    setGuest(result.data.guest===true);
    setReference(ref);
    if(result.data.guest)setClaimSaved(storeCustomerClaim({reference:ref,token}));
   }
   const finished=new Set(uploaded);
   for(const doc of requiredDocuments){
    if(finished.has(doc.slot))continue;
    const file=files[doc.slot];
    if(!file)throw Error("الرجاء إعادة اختيار المستند الناقص: "+doc.title);
    const form=new FormData();
    form.set("reference",ref);form.set("purpose","DOCUMENT");form.set("label",doc.title);form.set("file",file);
    const response=await fetch("/api/customer/request-attachments",{method:"POST",credentials:"include",headers:{"x-arees-request-token":token},body:form});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result?.success)throw Error("تم إنشاء الطلب رقم "+ref+" لكن تعذر رفع "+doc.title+": "+(result?.message||"حاول مجدداً دون إنشاء طلب آخر."));
    finished.add(doc.slot);setUploaded([...finished]);
   }
   setSent(true);setNotice("تم إرسال طلب الرخصة وحفظ المستندات الثلاثة بأمان. حالة الطلب: جديد — تحت المراجعة.");
  }catch(e){setError(e instanceof Error?e.message:"تعذر استكمال الطلب، أعد المحاولة.");}
  finally{setBusy(false);}
 }
 return <main dir="rtl" className="min-h-screen bg-[#F7F4EC] px-4 pb-20 pt-28 text-[#123D35] md:px-8 md:pt-32">
  <div className="mx-auto max-w-7xl">
   <div className="overflow-hidden rounded-[24px]"><img src="/Image/hero/arees-driving-license-banner-v2.png" alt="إصدار رخصة القيادة الدولية" className="block h-auto w-full object-contain"/></div>
   <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(270px,.85fr)_minmax(0,1.4fr)]">
    <aside className="rounded-3xl border border-[#D4AF37]/45 bg-[#0D3B34] p-5 text-white shadow-lg lg:sticky lg:top-28">
      <div className="flex items-center justify-between gap-2">
       <p className="text-xs font-black text-[#E7C779]">خدمات أريس · إصدار بالطلب</p>
       <LicenseShare title={offer?.title||"رخصة القيادة الدولية"}/>
      </div>
      <h1 className="mt-3 text-2xl font-black">{offer?.title||"رخصة القيادة الدولية"}</h1>
      <div className="mt-4 overflow-hidden rounded-2xl bg-[#F8F3E7]"><img src={offer?.bannerUrl||"/Image/social/arees-license-share.webp"} onError={e=>{if(!e.currentTarget.src.endsWith("/arees-license-share.webp"))e.currentTarget.src="/Image/social/arees-license-share.webp";}} alt="رخصة القيادة الدولية" className="aspect-square w-full object-contain"/></div>
      <p className="mt-4 text-sm leading-8">{offer?.description||"أرسل بياناتك ومستنداتك المطلوبة عبر نموذج آمن. يراجع فريق أريس الطلب قبل التنفيذ والتواصل معك."}</p>
      <p className="mt-3 text-lg font-black text-[#EFD69D]">{priceUnavailable?"تعذر تحميل السعر حالياً":<>{offer?.price??199} ر.س <span className="text-xs font-normal">{offer?offer.terms:"شامل التوصيل · سنة واحدة"}</span></>}</p>
      <p className="mt-3 rounded-xl border border-white/20 bg-white/10 p-3 text-xs leading-7">المطلوب: جواز سفر ساري، رخصة قيادة محلية سارية، صورة بخلفية بيضاء، الطول ولون العين، وعنوان وموقع التوصيل. لا توجد خانة فئة الرخصة.</p>
      <a href="https://wa.me/966580091220?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D8%B1%D8%BA%D8%A8%20%D9%81%D9%8A%20%D8%B7%D9%84%D8%A8%20%D8%B1%D8%AE%D8%B5%D8%A9%20%D9%82%D9%8A%D8%A7%D8%AF%D8%A9%20%D8%AF%D9%88%D9%84%D9%8A%D8%A9" target="_blank" rel="noopener noreferrer" className="mt-5 block rounded-xl border border-[#D7B762] px-4 py-3 text-center text-sm font-bold">تواصل مع أريس عبر واتساب ↗</a>
    </aside>
    <section id="license-form" className="scroll-mt-28 rounded-3xl border border-[#D4AF37]/35 bg-white p-5 shadow-sm md:p-8">
      <h2 className="text-xl font-black">نموذج طلب الرخصة الدولية</h2>
      <p className="mt-2 text-sm text-[#61736C]">أرسل طلبك مباشرة من دون تسجيل الدخول. نحتفظ بمستنداتك في تخزين خاص.</p>
      {reference&&<p role="status" className="mt-4 rounded-xl border border-[#D4AF37]/45 bg-[#FFFAEE] p-3 text-sm"><b>رقم الطلب:</b> <span dir="ltr" className="font-mono">{reference}</span>{!claimSaved&&<span className="block text-xs">تعذّر حفظ المتابعة على هذا الجهاز. احتفظ بالرقم للتواصل مع خدمة العملاء.</span>}</p>}
      {error&&<p role="alert" className="mt-4 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>}
      {notice&&<p role="status" className="mt-4 rounded-xl border border-green-300 bg-green-50 p-4 text-sm font-bold text-green-800">{notice}</p>}
      {sent?<div className="mt-6 rounded-2xl border border-[#B8D3BD] bg-[#F4FBF4] p-5">
        <p className="text-lg font-black">تم تسجيل الطلب والمرفقات بنجاح.</p>
        <p className="mt-2 text-sm">حالة طلبك الآن: جديد — قيد مراجعة الإدارة. لا يُعد هذا إصداراً للرخصة أو تأكيداً للدفع.</p>
        {guest&&claimSaved&&<p className="mt-2 text-sm">تابع طلبك من «طلباتي» على هذا المتصفح. استخدم جهازك الشخصي فقط.</p>}
        {guest&&email.trim()&&claimSaved&&<LicenseAccount name={name.trim()} email={email.trim()} reference={reference}/>}
        {(!guest||claimSaved)&&<Link href={"/my-requests?reference="+encodeURIComponent(reference)} className="mt-4 inline-flex rounded-xl bg-[#0D3B34] px-5 py-3 text-sm font-bold text-white">انتقل إلى طلباتي ←</Link>}
      </div>:<form onSubmit={send} className="mt-5 grid gap-4 sm:grid-cols-2">
       <label className={label}>الاسم الكامل<input required disabled={!!reference} minLength={2} maxLength={100} autoComplete="name" className={field} value={name} onChange={e=>setName(e.target.value)}/></label>
       <label className={label}>الجنسية<input required disabled={!!reference} maxLength={80} className={field} value={nationality} onChange={e=>setNationality(e.target.value)}/></label>
       <label className={label}>بلد الإقامة<input required disabled={!!reference} maxLength={100} className={field} value={residence} onChange={e=>setResidence(e.target.value)}/></label>
       <label className={label}>الدولة المراد استخدامها فيها<input required disabled={!!reference} maxLength={100} className={field} value={destination} onChange={e=>setDestination(e.target.value)}/></label>
       <label className={label}>تاريخ السفر المتوقع<input required disabled={!!reference} type="date" min={today} className={field} value={travelDate} onChange={e=>setTravelDate(e.target.value)}/></label>
       <label className={label}>انتهاء الرخصة المحلية<input required disabled={!!reference} type="date" min={today} className={field} value={licenseValidUntil} onChange={e=>setLicenseValidUntil(e.target.value)}/></label>
       <label className={label}>الطول (سم)<input required disabled={!!reference} maxLength={10} inputMode="numeric" className={field} value={height} onChange={e=>setHeight(e.target.value)} placeholder="مثلاً 175"/></label>
       <label className={label}>لون العين<input required disabled={!!reference} maxLength={40} className={field} value={eyeColor} onChange={e=>setEyeColor(e.target.value)} placeholder="مثلاً بني"/></label>
       <label className={label}>مفتاح الدولة<select disabled={!!reference} className={field} value={countryCode} onChange={e=>setCountryCode(e.target.value)}>{codes.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
       {countryCode==="other"&&<label className={label}>مفتاح الاتصال<input disabled={!!reference} required inputMode="numeric" pattern="[0-9]{1,4}" className={field} value={customCode} onChange={e=>setCustomCode(e.target.value)}/></label>}
       <label className={label}>رقم الهاتف<input disabled={!!reference} required minLength={6} maxLength={15} inputMode="tel" pattern="[0-9]{6,15}" className={field} value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,""))}/></label>
       <label className={label}>البريد الإلكتروني (اختياري لإنشاء حساب بعد الإرسال)<input disabled={!!reference} type="email" maxLength={180} className={field} value={email} onChange={e=>setEmail(e.target.value)}/></label>
       <label className={label+" sm:col-span-2"}>عنوان التوصيل (المدينة والحي)<input disabled={!!reference} required maxLength={180} className={field} value={deliveryAddress} onChange={e=>setDeliveryAddress(e.target.value)}/></label>
       <label className={label+" sm:col-span-2"}>رابط موقع التوصيل من الخرائط<input disabled={!!reference} required type="url" placeholder="https://maps.google.com/..." className={field} value={deliveryLink} onChange={e=>setDeliveryLink(e.target.value)}/></label>
       <div className="sm:col-span-2 rounded-2xl border border-[#D4AF37]/35 bg-[#FAF8F2] p-4">
        <h3 className="text-sm font-black">المرفقات الإلزامية (3)</h3>
        <p className="mt-1 text-xs">المسموح PDF وJPG وPNG وWebP، بحد أقصى 5 ميجابايت لكل ملف. لا تشارك مستنداتك عبر رابط عام.</p>
        <div className="mt-4 grid gap-3">{requiredDocuments.map(doc=><label key={doc.slot} className="min-w-0 rounded-xl border border-[#E0D2B4] bg-white p-4 text-xs font-bold">
         <span className="block text-sm">{doc.title} {uploaded.includes(doc.slot)?"✓ تم الحفظ":""}</span>
         <span className="mb-2 block font-normal text-[#62746A]">{doc.hint}</span>
         <span className={`relative flex min-h-12 items-center gap-3 rounded-xl border p-2 shadow-[inset_0_2px_5px_#0002] focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-[#0D3B34] ${files[doc.slot]?"border-emerald-600 bg-emerald-50 text-emerald-900":"border-red-500 bg-red-50 text-red-800 hover:bg-red-100"}`}>
          <span className={`shrink-0 rounded-lg px-3 py-2 text-white ${files[doc.slot]?"bg-emerald-800":"bg-red-700"}`}>
           {uploaded.includes(doc.slot)?"تم الرفع":files[doc.slot]?"تغيير الملف":"اختيار ملف"}
          </span>
          <span aria-live="polite" className="min-w-0 break-all">{files[doc.slot]?<>✓ <bdi>{files[doc.slot]?.name}</bdi></>:"لم يتم اختيار ملف"}</span>
          <input aria-label={doc.title} disabled={busy||uploaded.includes(doc.slot)} required={!uploaded.includes(doc.slot)} type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" className="absolute inset-0 h-full w-full cursor-pointer opacity-0 file:cursor-pointer disabled:cursor-default" onChange={e=>pick(doc.slot,e.target.files?.[0]||null)}/>
         </span>
        </label>)}</div>
       </div>
       <label className={label+" sm:col-span-2"}>ملاحظات إضافية (اختياري)<textarea disabled={!!reference} maxLength={300} rows={3} className={field} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
       <p className="sm:col-span-2 rounded-xl bg-[#F8F1E2] p-3 text-xs leading-6">إرسال الطلب للمراجعة فقط، ولا يترتب عليه دفع أو إصدار تلقائي. يمكنك إنشاء حساب بعد الإرسال.</p>
       <div className="sm:col-span-2 flex flex-wrap justify-center gap-3">
        <button type="submit" disabled={busy} className="min-w-[210px] rounded-xl bg-[#0D3B34] px-6 py-3 text-sm font-black text-white disabled:opacity-50">{busy?"جارٍ حفظ الطلب والمستندات...":reference?"إعادة محاولة رفع المستندات الناقصة":"إرسال طلب الرخصة والمستندات"}</button>
        <a href="https://wa.me/966580091220" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-[#B38A25] px-5 py-3 text-sm font-black">واتساب للاستفسارات</a>
       </div>
      </form>}
    </section>
   </div>
  </div>
 </main>;
}

function LicenseAccount({name,email,reference}:{name:string;email:string;reference:string}){
 const [step,setStep]=useState<"start"|"password"|"send"|"code">("start");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const next="/my-requests?reference="+encodeURIComponent(reference)+"&linkLicense=1";
 async function post(path:string,body:Record<string,string>){
  const response=await fetch("/api/auth/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok||!result.success){
   if(result.error==="EMAIL_ALREADY_EXISTS"||result.error==="EMAIL_ALREADY_VERIFIED")throw Error("إذا كان لديك حساب، سجّل الدخول بالبريد نفسه لربط الطلب.");
   if(response.status===429)throw Error("محاولات كثيرة. حاول لاحقاً.");
   throw Error(path==="verify-email/confirm"?"راجع رمز التحقق أو اطلب رمزاً جديداً.":"تعذّر إكمال الخطوة. طلب الرخصة محفوظ.");
  }
  return result;
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(busy)return;
  const form=new FormData(event.currentTarget);
  setBusy(true);setMessage("");
  try{
   if(step==="code"&&form.get("code")){
    const result=await post("verify-email/confirm",{email,code:String(form.get("code")).trim()});
    if(result.data?.sessionCreated)window.location.assign(next);
    else setMessage("سجّل الدخول بالبريد المؤكد لربط الطلب.");
    return;
   }
   if(step==="password"){
    const [firstName,...rest]=name.split(/\s+/);
    await post("register",{email,firstName,lastName:rest.join(" "),role:"CUSTOMER",password:String(form.get("password"))});
    setStep("send");
   }
   await post("verify-email/request",{email});
   setStep("code");setMessage("أدخل الرمز المرسل إلى بريدك.");
  }catch(err){setMessage(err instanceof Error?err.message:"تعذّر الاتصال. طلبك محفوظ.");}
  finally{setBusy(false);}
 }
 return <div className="mt-4 border-t border-emerald-900/20 pt-3 text-sm">
  <p>لمتابعة الطلب من أي جهاز، أنشئ حساباً اختيارياً باسمك وبريدك <bdi>{email}</bdi> أو ادخل بحسابك المؤكد بنفس البريد.</p>
  {step==="start"?<button type="button" onClick={()=>setStep("password")} className="mt-2 font-bold underline">إنشاء حساب ببيانات الطلب</button>:
   <form onSubmit={submit} className="mt-3 grid gap-2">
    {step==="password"&&<label>كلمة مرور جديدة (8 خانات على الأقل، حرف إنجليزي ورقم)
     <input name="password" autoComplete="new-password" type="password" required minLength={8} maxLength={72} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,}" className="block w-full rounded-lg border bg-white p-3"/>
    </label>}
    {step==="code"&&<label>رمز التحقق
     <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} className="block w-full rounded-lg border bg-white p-3"/>
    </label>}
    <button disabled={busy} className="rounded-lg bg-[#0D3B34] p-3 font-bold text-white">{busy?"لحظة…":step==="code"?"تأكيد البريد وربط الطلب":step==="send"?"إرسال الرمز":"إنشاء الحساب وإرسال الرمز"}</button>
    {step==="code"&&<button type="button" disabled={busy} onClick={()=>{setStep("send");setMessage("");}}>طلب رمز جديد</button>}
    <span role="status">{message}</span>
   </form>}
  <Link className="mt-2 block underline" href={"/login?next="+encodeURIComponent(next)}>تسجيل الدخول وربط الطلب</Link>
 </div>;
}
