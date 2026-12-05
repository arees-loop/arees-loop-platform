"use client";

import { useState } from "react";
import Link from "next/link";

const methods = [
  { id: "neoleap", name: "نيو ليب", category: "الدفع المباشر", fields: ["Merchant ID", "API Key", "Authorization"] },
  { id: "madafooat", name: "مدفوع", category: "التقسيط", fields: ["API Key", "App Code", "Authorization"] },
  { id: "mispay", name: "MisPay", category: "اشترِ الآن وادفع لاحقاً", fields: ["App ID", "App Secret", "Public Key"] },
  { id: "tabby", name: "تابي", category: "التقسيط", fields: ["Public Key", "Secret Key"] },
  { id: "tamara", name: "تمارا", category: "التقسيط", fields: ["Merchant Token", "Notification Token"] },
  { id: "emkan", name: "إمكان", category: "التمويل", fields: ["Merchant ID", "API Credentials"] },
] as const;

export default function PaymentMethodsPage() {
  const [selected, setSelected] = useState<string>("mispay");
  const current = methods.find(method => method.id === selected) ?? methods[0];
  const [demo,setDemo] = useState<string[]>([]);
  return <main dir="rtl" className="mx-auto max-w-6xl px-5 py-10 text-[#173C35]">
    <Link href="/admin/settings" className="text-sm text-[#9A7020]">الإعدادات ←</Link>
    <h1 className="mt-3 text-3xl font-black">طرق الدفع</h1>
    <p className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-950" role="status">
      واجهة إعداد أولية فقط — جميع الوسائل غير مفعّلة. لا تدخل مفاتيح API حقيقية هنا. حفظ الأسرار واختبار الاتصال والتفعيل يحتاج إلى خدمة خلفية محمية واختبار مستقل قبل تشغيل المدفوعات.
    </p>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      {methods.map(method => <section key={method.id} className="rounded-2xl border border-[#D4AF37]/30 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">{method.name}</h2><p className="text-sm text-gray-500">{method.category}</p></div><span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">غير مفعّل</span></div>
        <label className="mt-3 flex items-center gap-2 text-xs"><input type="checkbox" checked={demo.includes(method.id)} onChange={event => setDemo(previous => event.target.checked ? [...previous,method.id] : previous.filter(id => id !== method.id))} /> عرض في المعاينة فقط</label>
        <button type="button" onClick={() => setSelected(method.id)} className="mt-4 rounded-lg border border-[#D4AF37] px-4 py-2 text-sm font-bold hover:bg-[#FBF7ED]">عرض متطلبات الربط</button>
      </section>)}
    </div>
    <section className="mt-8 rounded-2xl border bg-white p-6"><h2 className="text-xl font-black">معاينة طرق الدفع — غير متصلة</h2><p className="mt-2 text-sm text-gray-600">هذه المعاينة لا تحفظ الاختيارات ولا تعرضها للعملاء.</p><div className="mt-4 flex flex-wrap gap-3">{methods.filter(method => demo.includes(method.id)).map(method => <span key={method.id} className="rounded-xl border border-[#D4AF37] bg-[#FBF8F0] px-5 py-3 text-lg font-black">{method.name}</span>)}</div></section>
    <section className="mt-8 rounded-2xl border border-[#D4AF37]/30 bg-white p-6">
      <h2 className="text-xl font-black">الربط والإعدادات — {current.name}</h2>
      <p className="mt-2 text-sm text-gray-600">الحقول التالية توضيحية فقط ولا تستقبل أو تخزن أي أسرار.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">{current.fields.map(field => <div key={field}><label className="mb-2 block text-sm font-semibold">{field}</label><input disabled type="password" placeholder="سيُتاح بعد تجهيز التخزين الآمن" className="w-full rounded-xl border bg-gray-50 p-3 text-sm" /></div>)}</div>
      <div className="mt-6 flex gap-3"><button disabled className="rounded-xl bg-gray-200 px-5 py-3 text-sm text-gray-600">اختبار الاتصال</button><button disabled className="rounded-xl bg-gray-200 px-5 py-3 text-sm text-gray-600">حفظ وتفعيل</button></div>
    </section>
  </main>;
}
