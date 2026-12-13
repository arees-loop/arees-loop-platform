"use client";
import Link from "next/link";
import { useState } from "react";
import PaymentProviderLogo from "@/app/components/PaymentProviderLogo";
const options = [
 {id:"mada",label:"مدى",kind:"بطاقات"},
 {id:"visa",label:"Visa",kind:"بطاقات"},
 {id:"mastercard",label:"Mastercard",kind:"بطاقات"},
 {id:"apple",label:"Apple Pay",kind:"محفظة"},
 {id:"bank",label:"التحويل البنكي",kind:"تحويل"},
 {id:"tabby",label:"تابي",kind:"تقسيط"},
 {id:"tamara",label:"تمارا",kind:"تقسيط"},
 {id:"madafooat",label:"MADFU – مدفوع",kind:"تقسيط"},
 {id:"mispay",label:"MIS Pay – ميس باي",kind:"تقسيط"},
 {id:"emkan",label:"إمكان",kind:"تمويل"}
];
export default function CheckoutPreviewPage(){
 const [selected,setSelected]=useState("");
 return <main dir="rtl" className="min-h-screen bg-[#FBF8F1] px-4 py-10 text-[#173C35]">
 <div className="mx-auto max-w-3xl">
 <Link href="/admin/settings/payment-methods" className="text-sm text-[#9B752B]">← العودة لطرق الدفع</Link>
 <h1 className="mt-3 text-3xl font-black">إتمام الدفع</h1>
 <div role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-950">معاينة إدارية فقط — لا يوجد طلب حقيقي أو مبلغ مستحق، ولا تتصل هذه الصفحة بأي بوابة دفع. جميع الوسائل أدناه أمثلة توضيحية وليست مفعّلة للعملاء.</div>
 <section className="mt-6 rounded-2xl border border-[#D4AF37]/30 bg-white p-6 shadow-sm">
 <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-bold">ملخص الطلب</h2><span className="rounded-lg bg-gray-100 px-3 py-2 text-sm">طلب تجريبي</span></div>
 <div className="mt-4 flex justify-between border-t pt-4 text-sm"><span>الخدمة</span><strong>برنامج سياحي — مثال</strong></div>
 <div className="mt-4 flex justify-between text-sm"><span>إجمالي الطلب التجريبي</span><strong>5,500 ر.س</strong></div>
 <p className="mt-3 text-xs text-gray-500">هذا المبلغ للعرض فقط وليس سعراً لأي خدمة فعلية.</p>
 </section>
 <section className="mt-5 rounded-2xl border border-[#D4AF37]/30 bg-white p-6 shadow-sm">
 <h2 className="text-xl font-bold">بيانات العميل</h2>
 <p className="mt-2 text-sm text-gray-600">في الحجز الحقيقي، يستطيع العميل التصفح وتعبئة الطلب أولاً، ثم يُطلب منه تسجيل الدخول قبل إتمام الدفع مع الاحتفاظ ببيانات الطلب.</p>
 <div className="mt-4 rounded-xl bg-[#F5F6F4] p-4 text-sm">حالة العرض: مستخدم تجريبي — لا توجد جلسة دخول أو بيانات شخصية في هذه الصفحة.</div>
 </section>
 <section className="mt-5 rounded-2xl border border-[#D4AF37]/30 bg-white p-6 shadow-sm">
 <h2 className="text-xl font-bold">اختر طريقة الدفع</h2>
 <p className="mt-2 text-sm text-gray-600">تخطيط تجريبي للوسائل. عند التكامل الحقيقي ستظهر الوسائل المفعّلة والمتاحة فقط وفق القيود.</p>
 <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{options.map(option=><button type="button" key={option.id} onClick={()=>setSelected(option.id)} aria-pressed={selected===option.id} className={`rounded-xl border p-4 text-right transition ${selected===option.id?"border-[#B99436] bg-[#FFF9E8]":"border-gray-200 bg-white hover:border-[#D4AF37]"}`}><PaymentProviderLogo providerId={option.id} className="mb-2 h-10 w-32"/><span className="block text-base font-black">{option.label}</span><span className="mt-1 block text-xs text-gray-500">{option.kind} — عرض فقط</span></button>)}</div>
 <div className="mt-5 rounded-xl border bg-gray-50 p-4 text-sm">الوسيلة المختارة: <strong>{options.find(option=>option.id===selected)?.label??"لم يتم الاختيار"}</strong></div>
 <button type="button" disabled className="mt-5 w-full cursor-not-allowed rounded-xl bg-gray-300 p-4 font-bold text-gray-700">تأكيد الدفع — غير متاح في المعاينة</button>
 </section>
 </div>
 </main>;
}
