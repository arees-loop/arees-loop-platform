"use client";
import Link from "next/link";
import { useState } from "react";
import PaymentProviderLogo from "@/app/components/PaymentProviderLogo";
import { evaluatePaymentMethod, type PaymentMethodId, type PaymentRule } from "@/lib/payment-method-policy";
const installmentMethods: PaymentMethodId[] = ["tabby","tamara","madafooat","mispay","emkan"];
const names: Record<PaymentMethodId,string> = { mada:"مدى",visa:"Visa",mastercard:"Mastercard",apple_pay:"Apple Pay",stc_pay:"STC Pay",bank_transfer:"التحويل البنكي",neoleap:"نيو ليب",tabby:"تابي",tamara:"تمارا",madafooat:"MADFU – مدفوع",mispay:"MIS Pay – ميس باي",emkan:"إمكان" };
export default function PaymentRestrictionsPage(){
 const [method,setMethod]=useState<PaymentMethodId|"all_installments">("tabby");
 const selectedMethods: PaymentMethodId[] = method === "all_installments" ? installmentMethods : [method];
 const [service,setService]=useState("global_tours");
 const [amount,setAmount]=useState("6500");
 const [threshold,setThreshold]=useState("6000");
 const [rules,setRules]=useState<PaymentRule[]>([]);
 const results=selectedMethods.map(id=>({id,...evaluatePaymentMethod(id,{totalSar:Number(amount),serviceCodes:[service],productIds:[]},{enabled:true,connected:true,supported:true},rules)}));
 return <main dir="rtl" className="mx-auto max-w-5xl px-5 py-10 text-[#173C35]">
 <Link href="/admin/settings/payment-methods" className="text-sm text-[#98741F]">← طرق الدفع</Link>
 <h1 className="mt-3 text-3xl font-black">قيود الدفع</h1>
 <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">يمكن اختيار «كل وسائل الدفع بالأقساط» لتطبيق نفس القيد على تابي وتمارا ومدفوع وميس باي وإمكان معاً. محاكاة تجريبية فقط. لا تُحفظ القواعد ولا تطبق على العملاء. حالة اتصال المزود مفترضة للمعاينة فقط. لا تدخل بيانات حقيقية.</p>
 <div className="mt-6 grid gap-4 rounded-2xl border bg-white p-6 md:grid-cols-2">
 <label className="text-sm">وسيلة الدفع<select className="mt-2 w-full rounded-lg border p-3" value={method} onChange={e=>setMethod(e.target.value as PaymentMethodId|"all_installments")}><option value="all_installments">كل وسائل الدفع بالأقساط</option>{(Object.keys(names) as PaymentMethodId[]).map(id=><option key={id} value={id}>{names[id]}</option>)}</select></label>
 <label className="text-sm">الخدمة<select className="mt-2 w-full rounded-lg border p-3" value={service} onChange={e=>setService(e.target.value)}><option value="global_tours">الرحلات العالمية</option><option value="local_tours">السياحة المحلية</option><option value="flights">الطيران</option><option value="ferries">البواخر</option><option value="visas">التأشيرات</option><option value="hotels">الفنادق</option></select></label>
 <label className="text-sm">إخفاء الوسيلة إذا تجاوز الإجمالي (ريال)<input type="number" min="0" className="mt-2 w-full rounded-lg border p-3" value={threshold} onChange={e=>setThreshold(e.target.value)}/></label>
 <label className="text-sm">قيمة الحجز في المعاينة (ريال)<input type="number" min="0" className="mt-2 w-full rounded-lg border p-3" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
 <button type="button" className="rounded-xl bg-[#173C35] px-5 py-3 text-sm font-bold text-white" onClick={()=>{const limit=Number(threshold);if(!Number.isFinite(limit)||limit<0)return;setRules(previous=>[...previous,...selectedMethods.map((id,index)=>({id:String(Date.now())+"-"+String(previous.length+index),method:id,action:"hide" as const,enabled:true,serviceCodes:[service],minTotalSar:limit+0.01}))]);}}>إضافة قيد للمعاينة</button>
 <div className="self-center text-sm"><p>النتيجة الافتراضية: <strong>{results.map(result=>`${names[result.id]}: ${result.visible?"ظاهرة":"مخفية"}`).join(" | ")}</strong></p><div className="mt-3 flex flex-wrap gap-3">{results.filter(result=>result.visible).map(result=><div key={result.id} className="flex items-center gap-2 rounded-xl border bg-white p-2"><PaymentProviderLogo providerId={result.id} className="h-10 w-32"/><span className="sr-only">{names[result.id]}</span></div>)}</div></div>
 </div>
 <div className="mt-5 space-y-2">{rules.map(rule=><div key={rule.id} className="flex items-center justify-between rounded-xl border bg-white p-4 text-sm"><span>إخفاء {names[rule.method]} للخدمة {rule.serviceCodes?.join(",")} عند تجاوز {((rule.minTotalSar??0)-0.01).toFixed(2)} ريال</span><button type="button" className="text-red-700" onClick={()=>setRules(previous=>previous.filter(x=>x.id!==rule.id))}>حذف</button></div>)}</div>
 </main>;
}
