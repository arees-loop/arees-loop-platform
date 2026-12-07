"use client";
import Link from "next/link";
import {useState} from "react";

type Provider={id:string;name:string;group:string;logo?:string;fields:{label:string;secret?:boolean}[];toggles:string[];note?:string};
const providers:Provider[]=[
{id:"neoleap",name:"مدفوعات البطاقات — نيو ليب",group:"مدفوعات البطاقات",fields:[],toggles:[],note:"بوابة الدفع المباشر منفصلة عن شركات التقسيط. يُحدد نموذج الربط بعد مراجعة عقد نيو ليب ووثائقها."},
{id:"tabby",name:"تابي",group:"اشترِ الآن وادفع لاحقاً",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/tabby.svg",fields:[{label:"المفتاح العام (Public Key)"},{label:"المفتاح الخاص (Secret Key)",secret:true}],toggles:["إظهار شعار تابي في صفحة المنتج","إتاحة الدفع بالأقساط الشهرية"]},
{id:"tamara",name:"تمارا",group:"اشترِ الآن وادفع لاحقاً",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/tamara.svg",fields:[{label:"Merchant Key",secret:true},{label:"Public Key"}],toggles:["إظهار شعار تمارا في صفحة المنتج"]},
{id:"mispay",name:"ميس باي",group:"اشترِ الآن وادفع لاحقاً",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/mispay.svg",fields:[{label:"App Id"},{label:"App Secret",secret:true},{label:"المفتاح العام (Merchant Public Key)"}],toggles:["إظهار شعار ميس باي في صفحة المنتج"]},
{id:"madafooat",name:"مدفوع",group:"اشترِ الآن وادفع لاحقاً",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/madfu.svg",fields:[{label:"API Key",secret:true},{label:"Authorization",secret:true},{label:"App Code"},{label:"Username"},{label:"Password",secret:true},{label:"PlatformTypeId"}],toggles:["إظهار شعار مدفوع في صفحة المنتج"]},
{id:"emkan",name:"إمكان",group:"اشترِ الآن وادفع لاحقاً",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/emkan.svg",fields:[{label:"API key (username)",secret:true},{label:"API secret (password)",secret:true},{label:"Merchant ID"}],toggles:["إظهار شعار إمكان في صفحة المنتج"]},
{id:"paypal",name:"باي بال",group:"محافظ رقمية",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/paypal.svg",fields:[{label:"البريد الإلكتروني المسجل في PayPal"}],toggles:[],note:"البريد وحده لا يثبت وجود تكامل API مباشر؛ الربط يحتاج إلى مراجعة متطلبات PayPal."},
{id:"mokafaa",name:"مكافآت الراجحي",group:"طرق دفع أخرى",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/mokafaa.svg",fields:[],toggles:["إتاحة استبدال نقاط مكافأة الراجحي"],note:"تفعيل الخدمة الفعلي مشروط بموافقة المزود والتكامل المعتمد."},
{id:"qitaf",name:"قطاف",group:"طرق دفع أخرى",logo:"https://cdn.assets.salla.network/prod/admin/cp/assets/images/qitaf.svg",fields:[],toggles:["إتاحة استبدال نقاط قطاف","إتاحة كسب نقاط قطاف"],note:"يتطلب الاشتراك والتقديم والموافقة قبل إعداد الربط."},
{id:"bank",name:"التحويل البنكي",group:"التحويل البنكي",fields:[],toggles:[],note:"تُدار الحسابات البنكية المعتمدة في قسم الحسابات البنكية."}
];
const groups=["مدفوعات البطاقات","اشترِ الآن وادفع لاحقاً","محافظ رقمية","طرق دفع أخرى","التحويل البنكي"];
function Logo({provider}:{provider:Provider}){const [failed,setFailed]=useState(false);if(provider.logo?.startsWith("https://")&&!failed)return <img src={provider.logo} alt={provider.name} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)} className="h-10 w-32 object-contain object-right" />;return <span role="img" aria-label={provider.name} className="rounded-lg border border-[#E9E3D5] bg-[#F8F6F1] px-3 py-2 text-sm font-black text-[#173C35]">{provider.name}</span>}
export default function PaymentsPage(){
const [selected,setSelected]=useState<string|null>(null);
const [previewToggles,setPreviewToggles]=useState<Record<string,boolean>>({});
const current=providers.find(p=>p.id===selected);
return <main dir="rtl" className="mx-auto max-w-6xl px-5 py-9 text-[#173C35]">
<Link href="/admin/settings" className="text-sm font-semibold text-[#98741F]">الإعدادات ←</Link>
<div className="mt-4 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-black">وسائل الدفع والسداد</h1><p className="mt-2 text-sm text-gray-600">إدارة وسائل الدفع والسداد، التقسيط، المحافظ، والحسابات البنكية في مكان واحد.</p></div><span className="rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">الربط المالي غير مفعّل</span></div>
<p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7">الشعارات الخارجية قد لا تكون متاحة؛ عند فشل تحميلها يظهر اسم الشركة بوضوح بدلاً من صورة مكسورة. استكمال الشعارات الأصلية يتطلب ملفات موثقة من المزودين. لا تدخل مفاتيح أو كلمات مرور حقيقية حالياً: الحقول معروضة للمعاينة فقط ولا يوجد تخزين أسرار أو اختبار اتصال أو تفعيل تحصيل. تشغيل أي وسيلة يحتاج إلى تكامل خلفي آمن واختبارات مزود الدفع.</p>
<div className="mt-4 flex flex-wrap gap-3"><Link className="rounded-xl border border-[#D4AF37]/40 bg-white px-4 py-2 text-sm font-bold" href="/admin/settings/payment-restrictions">قيود الدفع (معاينة)</Link><Link className="rounded-xl border border-[#D4AF37]/40 bg-white px-4 py-2 text-sm font-bold" href="/admin/settings/bank-accounts">إدارة الحسابات البنكية</Link></div>
{groups.map(group=><section key={group} className="mt-9"><h2 className="mb-4 text-lg font-black">{group}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{providers.filter(p=>p.group===group).map(p=><button type="button" key={p.id} onClick={()=>setSelected(p.id)} className="flex min-h-24 items-center justify-between rounded-2xl border border-[#E9E3D5] bg-white p-4 text-right shadow-sm transition hover:border-[#C5A147] hover:shadow-md"><div className="flex flex-col items-start gap-2"><Logo provider={p}/><span className="text-xs font-semibold text-[#173C35]">{p.name}</span><span className="text-[11px] text-amber-800">غير مفعّل — إعداد للمعاينة</span></div><span className="text-lg text-[#B38A25]">‹</span></button>)}</div></section>)}
{current&&<div role="presentation" className="fixed inset-0 z-50 flex justify-end bg-black/40" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}>
<section role="dialog" aria-modal="true" aria-label={current.name} className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-2xl">
<div className="flex items-center justify-between"><h2 className="text-xl font-black">{current.name}</h2><button type="button" onClick={()=>setSelected(null)} aria-label="إغلاق" className="rounded-full border px-3 py-1">✕</button></div>
<div className="my-7 flex justify-center"><Logo provider={current}/></div>
<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">إعدادات تجريبية للمعاينة فقط — لا تحفظ بيانات الربط ولا تفعّل الدفع.</p>
{current.fields.length>0&&<div className="mt-6 space-y-4"><h3 className="font-bold">بيانات الربط</h3>{current.fields.map(f=><label key={f.label} className="block text-sm font-semibold">{f.label} <span className="text-red-600">*</span><input disabled type={f.secret?"password":"text"} autoComplete="off" placeholder="يتاح بعد تجهيز التخزين الآمن" className="mt-2 w-full rounded-xl border bg-gray-50 p-3 text-sm" /></label>)}</div>}
{current.toggles.length>0&&<div className="mt-7 space-y-4"><h3 className="font-bold">الإعدادات — معاينة محلية</h3>{current.toggles.map((t,i)=>{const key=current.id+":"+i;return <label key={key} className="flex items-center justify-between gap-3 border-b pb-3 text-sm"><span>{t}</span><input type="checkbox" checked={!!previewToggles[key]} onChange={e=>setPreviewToggles(v=>({...v,[key]:e.target.checked}))} className="h-5 w-5 accent-[#0E5B55]"/></label>})}</div>}
{current.note&&<p className="mt-6 rounded-xl bg-sky-50 p-3 text-sm leading-7 text-sky-900">{current.note}</p>}
{current.id==="bank"&&<Link href="/admin/settings/bank-accounts" className="mt-6 inline-block rounded-lg border px-4 py-3 text-sm font-bold">فتح إدارة الحسابات البنكية</Link>}
<div className="mt-8 border-t pt-5"><label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled/> أوافق على شروط استخدام المزود بعد مراجعتها</label><button type="button" disabled className="mt-5 w-full rounded-xl bg-[#D4AF37]/50 p-3 font-bold text-white">حفظ وتفعيل — يتطلب التكامل الآمن</button></div>
</section></div>}
</main>}
