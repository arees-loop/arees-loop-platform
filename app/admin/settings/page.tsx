import Link from "next/link";
export default function PlatformSettingsPage(){
 return <main dir="rtl" className="mx-auto max-w-6xl px-5 py-10 text-[#0D3B34]">
 <p className="text-xs font-bold tracking-widest text-[#B38A25]">AREES TRAVEL ADMIN</p>
 <h1 className="mt-2 text-3xl font-black">إعدادات المنصة</h1>
 <p className="mt-3 text-sm leading-7 text-[#0D3B34]/70">مركز إدارة إعدادات أريس للسفر والسياحة. تُضاف أدوات التحكم الجديدة هنا حسب حاجة التشغيل.</p>
 <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
 <Link href="/admin/settings/checkout-preview" className="rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm"><span className="text-2xl">▤</span><h2 className="mt-5 text-lg font-black">إتمام الدفع</h2><p className="mt-2 text-sm leading-7">معاينة صفحة اختيار وسائل الدفع للعميل دون أي تحصيل أو اتصال ببوابات الدفع.</p><span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">عرض المعاينة ←</span></Link>
 <Link href="/admin/settings/payment-restrictions" className="rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm"><span className="text-2xl">⚙</span><h2 className="mt-5 text-lg font-black">قيود الدفع</h2><p className="mt-2 text-sm">معاينة شروط إظهار وإخفاء وسائل الدفع حسب الخدمة والمبلغ. غير مفعلة للعملاء.</p><span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">معاينة القيود ←</span></Link>
 <Link href="/admin/settings/payment-methods" className="group rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D4AF37] hover:shadow-lg"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F0E2] text-2xl text-[#B38A25]">▣</span><h2 className="mt-5 text-lg font-black">طرق الدفع</h2><p className="mt-2 text-sm leading-7 text-[#0D3B34]/65">إدارة مزودي الدفع والتقسيط. الواجهة حالياً تجريبية ولا تستقبل مفاتيح أو تفعل مدفوعات.</p><span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">فتح طرق الدفع ←</span></Link>

  <Link href="/admin/settings/bank-accounts" className="group rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D4AF37] hover:shadow-lg"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F0E2] text-2xl text-[#B38A25]">▣</span><h2 className="mt-5 text-lg font-black">الحسابات البنكية</h2><p className="mt-2 text-sm leading-7 text-[#0D3B34]/65">إضافة حسابات التحويل البنكي وتفعيلها أو تعطيلها. متاحة للسوبر أدمن فقط.</p><span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">إدارة الحسابات ←</span></Link>
  <Link href="/admin/navigation" className="group rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D4AF37] hover:shadow-lg">
   <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F0E2] text-2xl text-[#B38A25]">◉</span>
   <h2 className="mt-5 text-lg font-black">إظهار وإخفاء روابط الهيدر</h2>
   <p className="mt-2 text-sm leading-7 text-[#0D3B34]/65">تحكم في ظهور روابط القائمة العلوية للزوار دون حذف الصفحات.</p>
   <span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">فتح الإعدادات ←</span>
  </Link>
  <Link href="/admin/success-partners" className="group rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D4AF37] hover:shadow-lg">
   <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F0E2] text-2xl text-[#B38A25]">✧</span>
   <h2 className="mt-5 text-lg font-black">شركاء النجاح — الشريط المتحرك</h2>
   <p className="mt-2 text-sm leading-7 text-[#0D3B34]/65">إضافة الشعارات وتعديل ظهورها وترتيبها بالصفحة الرئيسية. متاح للسوبر أدمن فقط.</p>
   <span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">إدارة الشعارات ←</span>
  </Link>
  <Link href="/admin/users" className="group rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#D4AF37] hover:shadow-lg">
   <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F0E2] text-2xl text-[#B38A25]">♙</span>
   <h2 className="mt-5 text-lg font-black">المستخدمون والصلاحيات</h2>
   <p className="mt-2 text-sm leading-7 text-[#0D3B34]/65">إدارة المستخدمين الإداريين وصلاحيات الوصول حسب الدور.</p>
   <span className="mt-6 inline-block text-sm font-bold text-[#B38A25]">إدارة المستخدمين ←</span>
  </Link>
  <section className="rounded-3xl border border-[#D4AF37]/30 bg-white p-7 shadow-sm">
   <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F0E2] text-2xl text-[#B38A25]">⌘</span>
   <h2 className="mt-5 text-lg font-black">عناوين API والتكاملات</h2>
   <p className="mt-2 text-sm leading-7 text-[#0D3B34]/65">إعدادات ربط المنصات الخارجية. لا تُعرض مفاتيح الوصول أو الأسرار في الصفحة.</p>
   <p className="mt-4 text-xs font-semibold text-[#9A7020]">قيد التجهيز — لا يوجد تكامل جديد مفعّل</p>
  </section>
 </div>
 </main>
}
