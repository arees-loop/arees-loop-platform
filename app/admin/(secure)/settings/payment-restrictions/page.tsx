"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { defaultPaymentRules, evaluatePaymentMethod, validPaymentRules, type PaymentRule } from "@/lib/payment-method-policy";

export default function PaymentRestrictionsPage() {
  const [rules, setRules] = useState<PaymentRule[]>(defaultPaymentRules);
  const [amount, setAmount] = useState("6500");
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("جارٍ تحميل القيود");
  const [saving, setSaving] = useState(false);
  const [method, setMethod] = useState<"tamara" | "tabby">("tamara");
  const [service, setService] = useState("flights");
  const [limit, setLimit] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/admin/payment-policy", { cache: "no-store" }).then(async r => {
      const data = await r.json();
      if (!r.ok || !validPaymentRules(data.rules)) throw Error();
      if (active) { setRules(data.rules); setReady(true); setMessage("القيود محفوظة في بيئة الاختبار فقط."); }
    }).catch(() => { if (active) setMessage("تعذر تحميل القيود من بيئة الاختبار المعزولة."); });
    return () => { active = false; };
  }, []);
  function threshold(method: "tamara" | "tabby", value: string) {
    const n = value === "" ? NaN : Number(value);
    setRules(old => old.map(r => r.id === "default-" + method ? { ...r, minTotalSar: n, minTotalExclusive: true } : r));
  }
  async function save() {
    if (!validPaymentRules(rules)) { setMessage("تحقق من قيم القيود."); return; }
    setSaving(true);
    try {
      const r = await fetch("/api/admin/payment-policy", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules }) });
      if (!r.ok) throw Error();
      setMessage("تم حفظ القيود في بيئة الاختبار.");
    } catch { setMessage("تعذر حفظ القيود."); }
    finally { setSaving(false); }
  }
  return <main dir="rtl" className="mx-auto max-w-4xl px-5 py-10 text-[#173C35]">
    <Link href="/admin/settings/payment-methods" className="text-sm underline">طرق الدفع</Link>
    <h1 className="mt-4 text-3xl font-black">قيود الدفع</h1>
    <p className="my-4 text-sm">تطبق القيود المحفوظة على إجمالي الطلب المحسوب في الخادم. لا يؤدي حفظها إلى تفعيل أي مزود.</p>
    <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">{message}</p>
    <div className="mt-5 space-y-4 rounded-2xl border bg-white p-5">
      {(["tamara", "tabby"] as const).map(method => {
        const rule = rules.find(r => r.id === "default-" + method);
        return <label key={method} className="block text-sm font-bold">
          {method === "tamara" ? "تمارا" : "تابي"} متاح عند تجاوز المبلغ
          <input type="number" min="0" step="0.01" disabled={!ready || !rule} value={rule?.minTotalSar ?? ""} onChange={e => threshold(method, e.target.value)} className="mt-2 block w-full rounded-lg border p-3" />
        </label>;
      })}
      <button type="button" disabled={!ready || saving} onClick={() => void save()} className="rounded-xl bg-[#173C35] px-5 py-3 text-white disabled:opacity-40">حفظ القيود</button>
    </div>
    <div className="mt-5 space-y-3 rounded-2xl border bg-white p-5">
      <h2 className="font-bold">قيود الإخفاء حسب الخدمة</h2>
      <label className="block text-sm">المزود
        <select value={method} onChange={e => setMethod(e.target.value as "tamara" | "tabby")} className="mr-2 rounded-lg border p-2">
          <option value="tamara">تمارا</option><option value="tabby">تابي</option>
        </select>
      </label>
      <label className="block text-sm">الخدمة
        <select value={service} onChange={e => setService(e.target.value)} className="mr-2 rounded-lg border p-2">
          {Object.entries({ flights: "الطيران", hotels: "الفنادق", ferries: "البواخر", visas: "التأشيرات", global_tours: "الرحلات العالمية" }).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label className="block text-sm">الإخفاء عند تجاوز المبلغ
        <input type="number" min="0" step="0.01" value={limit} onChange={e => setLimit(e.target.value)} className="mr-2 rounded-lg border p-2" />
      </label>
      <button type="button" disabled={!ready || limit === "" || !Number.isFinite(Number(limit)) || Number(limit) < 0} onClick={() => {
        const next: PaymentRule = { id: "hide-" + crypto.randomUUID(), method, action: "hide", enabled: true, serviceCodes: [service], minTotalSar: Number(limit), minTotalExclusive: true };
        if (validPaymentRules([...rules, next])) { setRules(old => [...old, next]); setLimit(""); setMessage("أُضيف القيد. احفظ القيود لتطبيقه."); }
      }} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">إضافة قيد</button>
      {rules.filter(r => r.action === "hide").map(r => <p key={r.id} className="text-sm">
        {r.method} · {r.serviceCodes?.join(", ")} · {r.minTotalSar}
        <button type="button" onClick={() => setRules(old => old.filter(x => x.id !== r.id))} className="mr-3 text-red-700">إزالة القيد</button>
      </p>)}
      <button type="button" disabled={!ready || saving} onClick={() => void save()} className="rounded-xl bg-[#173C35] px-5 py-3 text-white disabled:opacity-40">حفظ جميع القيود</button>
    </div>
    <div className="mt-5 rounded-2xl border bg-white p-5">
      <label className="text-sm">مبلغ المعاينة<input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="mt-2 block w-full rounded-lg border p-3" /></label>
      {(["tamara", "tabby"] as const).map(method => {
        const result = evaluatePaymentMethod(method, { totalSar: Number(amount), serviceCodes: [], productIds: [] }, { enabled: true, connected: true, supported: true }, rules);
        return <p key={method} className="mt-3 text-sm">{method === "tamara" ? "تمارا" : "تابي"} — {result.visible ? "يستوفي القيد" : "لا يستوفي القيد"}</p>;
      })}
      <p className="mt-3 text-xs">المعاينة تختبر القيد فقط. إتاحة الدفع تتطلب جاهزية المزود أيضاً.</p>
    </div>
  </main>;
}
