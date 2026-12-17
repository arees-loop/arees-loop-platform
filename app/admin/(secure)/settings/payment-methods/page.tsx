"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import PaymentProviderLogo from "@/app/components/PaymentProviderLogo";
import { isPaymentProviderLogoId } from "@/lib/payment-provider-logos";

type Provider={id:string;name:string;group:string;logo?:string;fields:{key:string;label:string;secret?:boolean}[];toggles:string[];note?:string};
const providers:Provider[]=[
{id:"neoleap",name:"مدفوعات البطاقات — نيو ليب",group:"مدفوعات البطاقات",fields:[],toggles:[],note:"بوابة الدفع المباشر منفصلة عن شركات التقسيط. يُحدد نموذج الربط بعد مراجعة عقد نيو ليب ووثائقها."},
{id:"tabby",name:"تابي",group:"اشترِ الآن وادفع لاحقاً",logo:"/payment-icons/tabby.webp",fields:[{key:"merchantCode",label:"رمز التاجر (Merchant Code)"},{key:"secretKey",label:"المفتاح السري (Secret Key)",secret:true}],toggles:["إظهار شعار تابي في صفحة المنتج","إتاحة الدفع بالأقساط الشهرية"]},
{id:"tamara",name:"تمارا",group:"اشترِ الآن وادفع لاحقاً",logo:"/payment-icons/tamara.svg",fields:[{key:"apiToken",label:"رمز API (API Token)",secret:true},{key:"notificationToken",label:"رمز الإشعارات (Notification Token)",secret:true}],toggles:["إظهار شعار تمارا في صفحة المنتج"]},
{id:"mispay",name:"MIS Pay – ميس باي",group:"اشترِ الآن وادفع لاحقاً",logo:"/payment-icons/mispay.webp",fields:[{key:"appId",label:"معرّف التطبيق (App ID)"},{key:"appSecret",label:"سر التطبيق (App Secret)",secret:true}],toggles:["إظهار شعار ميس باي في صفحة المنتج"]},
{id:"madfu",name:"MADFU – مدفوع",group:"اشترِ الآن وادفع لاحقاً",logo:"/payment-icons/madfu.webp",fields:[{key:"apiKey",label:"مفتاح API (API Key)",secret:true},{key:"authorization",label:"رمز التفويض (Authorization)",secret:true},{key:"appCode",label:"رمز التطبيق (App Code)"},{key:"username",label:"اسم المستخدم (Username)"},{key:"password",label:"كلمة المرور (Password)",secret:true},{key:"platformTypeId",label:"معرّف نوع المنصة (Platform Type ID)"}],toggles:["إظهار شعار MADFU – مدفوع في صفحة المنتج"]},
{id:"emkan",name:"إمكان",group:"اشترِ الآن وادفع لاحقاً",logo:"/payment-icons/emkan.webp",fields:[{key:"apiKey",label:"مفتاح API (API Key)",secret:true},{key:"apiSecret",label:"سر API (API Secret)",secret:true},{key:"merchantId",label:"معرّف التاجر (Merchant ID)"}],toggles:["إظهار شعار إمكان في صفحة المنتج"]},
{id:"paypal",name:"باي بال",group:"محافظ رقمية",logo:"/payment-icons/paypal.svg",fields:[{key:"email",label:"البريد الإلكتروني المسجل في PayPal"}],toggles:[],note:"البريد وحده لا يثبت وجود تكامل API مباشر؛ الربط يحتاج إلى مراجعة متطلبات PayPal."},
{id:"mokafaa",name:"مكافآت الراجحي",group:"طرق دفع أخرى",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/mokafaa.svg",fields:[],toggles:["إتاحة استبدال نقاط مكافأة الراجحي"],note:"تفعيل الخدمة الفعلي مشروط بموافقة المزود والتكامل المعتمد."},
{id:"qitaf",name:"قطاف",group:"طرق دفع أخرى",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/qitaf.svg",fields:[],toggles:["إتاحة استبدال نقاط قطاف","إتاحة كسب نقاط قطاف"],note:"يتطلب الاشتراك والتقديم والموافقة قبل إعداد الربط."},
{id:"bank",name:"التحويل البنكي",group:"التحويل البنكي",logo:"/payment-icons/bank-transfer.svg",fields:[],toggles:[],note:"تُدار الحسابات البنكية المعتمدة في قسم الحسابات البنكية."}
];
const officialBrandLinks:Record<string,string>={tabby:"https://tabby.sa/en-SA/newsroom",tamara:"https://docs.tamara.co/docs/tamara-widget-implementation-guidelines-saudi-arabia"};
const groups=["مدفوعات البطاقات","اشترِ الآن وادفع لاحقاً","محافظ رقمية","طرق دفع أخرى","التحويل البنكي"];
function Logo({provider}:{provider:Provider}){
 if(isPaymentProviderLogoId(provider.id))return <PaymentProviderLogo providerId={provider.id}/>;
 if(!provider.logo)return <span aria-label={provider.name} className="inline-flex h-10 min-w-32 items-center justify-center rounded-lg px-3 text-lg font-black bg-[#F8F6F1] text-[#173C35]">{provider.name}</span>;
 return <img src={provider.logo} alt={provider.name} width={128} height={40} loading="lazy" referrerPolicy="no-referrer" className="h-10 w-32 object-contain object-right" />;
}
export default function PaymentsPage(){
const [selected,setSelected]=useState<string|null>(null);
const [credentials,setCredentials]=useState<Record<string,string>>({});
const [configured,setConfigured]=useState<Record<string,string[]>>({});
const [storageReady,setStorageReady]=useState(false);
const [storageMessage,setStorageMessage]=useState("جارٍ فحص التخزين الآمن...");
const [saving,setSaving]=useState(false);
const [saveMessage,setSaveMessage]=useState("");
useEffect(()=>{fetch("/api/admin/ksa-payment-providers",{cache:"no-store"}).then(r=>r.json()).then(d=>{setStorageReady(d.ready===true);setStorageMessage(d.ready===true?"التخزين المشفر جاهز لحفظ المفاتيح دون تفعيل الدفع":(d.message||"التخزين الآمن غير جاهز؛ الحفظ مغلق"));setConfigured(Object.fromEntries((d.providers||[]).map((p:{provider:string;configuredFields:string[]})=>[p.provider,p.configuredFields])));}).catch(()=>{setStorageReady(false);setStorageMessage("تعذر التحقق من التخزين الآمن؛ الحفظ مغلق");});},[]);
async function saveCredentials(){if(!current||!storageReady)return;setSaving(true);setSaveMessage("");try{const supported=new Set(["tabby","tamara","mispay","madfu","emkan"]);if(!supported.has(current.id))throw Error("هذه الوسيلة لا تدعم حفظ مفاتيح الربط حالياً.");const mapped=Object.fromEntries(current.fields.map(f=>[f.key,credentials[f.key]]).filter(([,v])=>typeof v==="string"&&v.trim()));const res=await fetch("/api/admin/ksa-payment-providers",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({provider:current.id,credentials:mapped,enabled:false})});const data=await res.json();if(!res.ok)throw Error(data.message||"تعذر الحفظ");setSaveMessage("تم حفظ المفاتيح مشفرة، والدفع ما زال غير مفعّل.");setCredentials({});setConfigured(v=>({...v,[current.id]:data.configuredFields||[]}));}catch(e){setSaveMessage(e instanceof Error?e.message:"تعذر الحفظ");}finally{setSaving(false);}}
async function testTamara(){
 setSaving(true);setSaveMessage("");
 try{
  const r=await fetch("/api/admin/ksa-payment-providers/test",{method:"POST"});
  const d=await r.json();
  if(!r.ok||d.connected!==true)throw Error();
  setSaveMessage("نجح اتصال API التجريبي. لم يُختبر توقيع الإشعارات بعد.");
 }catch{setSaveMessage("لم ينجح تأكيد اتصال تمارا التجريبي.");}finally{setSaving(false);}
}
const [previewToggles,setPreviewToggles]=useState<Record<string,boolean>>({});
const current=providers.find(p=>p.id===selected);
return <main dir="rtl" className="mx-auto max-w-6xl px-5 py-9 text-[#173C35]">
<Link href="/admin/settings" className="text-sm font-semibold text-[#98741F]">الإعدادات ←</Link>
<div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-black">وسائل الدفع والسداد</h1><p className="mt-2 text-sm text-gray-600">إدارة وسائل الدفع والسداد، التقسيط، المحافظ، والحسابات البنكية في مكان واحد.</p></div><span className="rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">الربط المالي غير مفعّل</span></div>
<p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7">شعارات تابي وMIS Pay وMADFU – مدفوع وإمكان محفوظة محلياً في المنصة، وشعار تمارا الحالي محفوظ كما هو. تسمية MADFU مستقلة عن Madafooat، ومعرّفات المزودين الداخلية لم تتغير. التخزين المشفر لا يصبح جاهزاً إلا بعد إعداد مفتاح الخادم والتحقق من جدول الإعدادات في قاعدة البيانات الحالية. لا تُدخل بيانات اعتماد حقيقية حتى تظهر حالة التخزين جاهزة؛ الحفظ لا يفعّل التحصيل، ولا توجد حالياً اختبارات اتصال أو دفع تجريبي للمزودين.</p>
<div className="mt-4 flex flex-wrap gap-3"><Link className="rounded-xl border border-[#D4AF37]/40 bg-white px-4 py-2 text-sm font-bold" href="/admin/settings/payment-restrictions">قيود الدفع (معاينة)</Link><Link className="rounded-xl border border-[#D4AF37]/40 bg-white px-4 py-2 text-sm font-bold" href="/admin/settings/bank-accounts">إدارة الحسابات البنكية</Link></div>
{groups.map(group=><section key={group} className="mt-9"><h2 className="mb-4 text-lg font-black">{group}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{providers.filter(p=>p.group===group).map(p=><button type="button" key={p.id} onClick={()=>{setSelected(p.id);setCredentials({});setSaveMessage("");}} className="flex min-h-24 items-center justify-between rounded-2xl border border-[#E9E3D5] bg-white p-4 text-right shadow-sm transition hover:border-[#C5A147] hover:shadow-md"><div className="flex flex-col items-start gap-2"><Logo provider={p}/><span className="text-xs font-semibold text-[#173C35]">{p.name}</span><span className="text-[11px] text-amber-800">غير مفعّل — إعداد للمعاينة</span></div><span className="text-lg text-[#B38A25]">‹</span></button>)}</div></section>)}
{current&&<div role="presentation" className="fixed inset-0 z-50 flex justify-end bg-black/40" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}>
<section role="dialog" aria-modal="true" aria-label={current.name} className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl">
<div className="flex items-center justify-between"><h2 className="text-xl font-black">{current.name}</h2><button type="button" onClick={()=>setSelected(null)} aria-label="إغلاق" className="rounded-full border px-3 py-1">✕</button></div>
<div className="my-7 flex justify-center"><Logo provider={current}/></div>{officialBrandLinks[current.id]&&<a href={officialBrandLinks[current.id]} target="_blank" rel="noopener noreferrer" className="text-sm underline text-[#173C35]">تحميل الشعار المعتمد من موقع المزود</a>}{configured[current.id]?.length>0&&<p className="text-xs text-emerald-800">حقول محفوظة سابقاً: {configured[current.id].length} (القيم السرية مخفية)</p>}
<p role="status" className="mt-3 rounded-lg border p-3 text-sm">{storageMessage}</p><p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">تُحفظ إعدادات الربط مشفرة في قاعدة بيانات المنصة الحالية بعد تجهيز مفتاح التشفير وجدول الإعدادات. حفظ المفاتيح لا يفعّل الدفع أو يسمح بتحصيل الأموال.</p>
{current.fields.length>0&&<div className="mt-6 space-y-4"><h3 className="font-bold">بيانات الربط</h3>{current.fields.map(f=><label key={f.key} className="block text-sm font-semibold">{f.label} <span className="text-red-600">*</span><input disabled={!storageReady} value={credentials[f.key]||""} onChange={e=>setCredentials(v=>({...v,[f.key]:e.target.value}))} type={f.secret?"password":"text"} autoComplete="off" placeholder={storageReady?"أدخل القيمة الجديدة (لن تُعرض بعد الحفظ)":"يتاح بعد تجهيز التخزين الآمن"} className="mt-2 w-full rounded-xl border bg-gray-50 p-3 text-sm" /></label>)}</div>}
{current.id==="tamara"&&<button type="button" disabled={!storageReady||saving||!configured.tamara?.includes("apiToken")||!configured.tamara?.includes("notificationToken")} onClick={()=>void testTamara()} className="mt-3 rounded-lg border px-4 py-2 text-sm disabled:opacity-40">اختبار اتصال Sandbox</button>}
{current.toggles.length>0&&<div className="mt-7 space-y-4"><h3 className="font-bold">الإعدادات — معاينة محلية</h3>{current.toggles.map((t,i)=>{const key=current.id+":"+i;return <label key={key} className="flex items-center justify-between gap-3 border-b pb-3 text-sm"><span>{t}</span><input type="checkbox" checked={!!previewToggles[key]} onChange={e=>setPreviewToggles(v=>({...v,[key]:e.target.checked}))} className="h-5 w-5 accent-[#0E5B55]"/></label>})}</div>}
{current.note&&<p className="mt-6 rounded-xl bg-sky-50 p-3 text-sm leading-7 text-sky-900">{current.note}</p>}
{current.id==="bank"&&<Link href="/admin/settings/bank-accounts" className="mt-6 inline-block rounded-lg border px-4 py-3 text-sm font-bold">فتح إدارة الحسابات البنكية</Link>}
{saveMessage&&<p role="status" className="mt-5 rounded-xl bg-amber-50 p-3 text-sm">{saveMessage}</p>}
{current.fields.length>0&&<button type="button" disabled={!storageReady||saving} onClick={saveCredentials} className="mt-5 w-full rounded-xl bg-[#173C35] p-3 font-bold text-white disabled:opacity-40">{saving?"جارٍ الحفظ...":"حفظ المفاتيح مشفرة (دون تفعيل الدفع)"}</button>}
<div className="mt-8 border-t pt-5"><label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled/> أوافق على شروط استخدام المزود بعد مراجعتها</label><button type="button" disabled className="mt-5 w-full rounded-xl bg-[#D4AF37]/50 p-3 font-bold text-white">حفظ وتفعيل — يتطلب التكامل الآمن</button></div>
</section></div>}
</main>}
