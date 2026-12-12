import Link from "next/link";
export default function PlatformSettingsPage(){
const items=[
{href:"/admin/settings/payment-methods",icon:"▣",title:"وسائل الدفع والسداد",description:"جميع وسائل الدفع والسداد، التقسيط، المحافظ، التحويل البنكي والقيود والتكاملات في صفحة واحدة."},
{href:"/admin/navigation",icon:"◉",title:"إظهار وإخفاء روابط الهيدر",description:"التحكم في ظهور روابط القائمة العلوية للزوار دون حذف الصفحات."},
{href:"/admin/success-partners",icon:"✧",title:"شركاء النجاح — الشريط المتحرك",description:"إضافة الشعارات وتعديل ظهورها وترتيبها بالصفحة الرئيسية."},
{href:"/admin/users",icon:"♙",title:"المستخدمون والصلاحيات",description:"إدارة المستخدمين الإداريين وصلاحيات الوصول حسب الدور."}
];
return <main dir="rtl" className="mx-auto max-w-6xl px-5 py-10 text-[#0D3B34]"><p className="text-xs font-bold tracking-widest text-[#B38A25]">AREES TRAVEL ADMIN</p><h1 className="mt-2 text-3xl font-black">إعدادات المنصة</h1><p className="mt-3 text-sm leading-7 text-[#0D3B34]/70">مركز إدارة إعدادات أريس للسفر والسياحة.</p><div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{items.map(item=><Link key={item.href} href={item.href} className="group rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D4AF37] hover:shadow-lg"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F0E2] text-2xl text-[#B38A25]">{item.icon}</span><h2 className="mt-5 text-lg font-black">{item.title}</h2><p className="mt-2 text-sm leading-7 text-[#0D3B34]/65">{item.description}</p><span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">فتح الإعدادات ←</span></Link>)}</div></main>}
