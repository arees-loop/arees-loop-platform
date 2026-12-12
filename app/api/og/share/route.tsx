import { ImageResponse } from "next/og";

/* eslint @next/next/no-img-element: "off" -- ImageResponse requires native img input. */

export const runtime = "edge";

const cards: Record<string, { title: string; description: string }> = {
  general: { title: "خدمات السفر والسياحة", description: "رحلتك تبدأ مع أريس" },
  flights: { title: "حجوزات الطيران", description: "عروض وخيارات سفر لوجهتك القادمة" },
  ferries: { title: "حجوزات البواخر", description: "رحلات جدة وسواكن وخيارات الحجز" },
  hotels: { title: "حجوزات الفنادق", description: "خيارات إقامة تناسب وجهتك ورحلتك" },
  visas: { title: "خدمات التأشيرات", description: "إجراءات السفر ومتابعة طلبك" },
  "international-driving-license": { title: "الرخصة الدولية", description: "خدمة إصدار الرخصة الدولية" },
  discover: { title: "اكتشف البرامج والتجارب", description: "وجهات وأنشطة سياحية مختارة" },
  experience: { title: "التجارب السياحية", description: "اكتشف تجارب تناسب رحلتك" },
  services: { title: "الخدمات السياحية", description: "خدمات سفر وسياحة من أريس" },
  events: { title: "الفعاليات والبرامج", description: "اكتشف برامج وفعاليات سياحية" },
  guides: { title: "المرشدون السياحيون", description: "تعرّف على المرشدين وخدماتهم" },
  partner: { title: "الشراكة السياحية", description: "انضم إلى خدمات أريس للسفر والسياحة" },
};

const partnerCards: Record<string, { title: string; description: string }> = {
  government: { title: "الشراكة للجهات الحكومية", description: "أبرزوا وجهاتكم وبرامجكم السياحية" },
};

const discoveryCards: Record<string, { title: string; description: string }> = {
  domestic: { title: "برامج سياحية محلية", description: "اكتشف وجهات المملكة وتجاربها" },
  international: { title: "برامج سياحية عالمية", description: "خطط لرحلتك إلى وجهات العالم" },
  cruise: { title: "رحلات الكروز", description: "اكتشف البحر والوجهات البحرية" },
  experiences: { title: "التجارب والأنشطة السياحية", description: "تصفح تجارب سياحية تناسب رحلتك" },
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const service = url.searchParams.get("service") || "general";
  const card = service === "discover"
    ? discoveryCards[url.searchParams.get("type") || "experiences"] || discoveryCards.experiences
    : service === "partner"
      ? partnerCards[url.searchParams.get("type") || ""] || cards.partner
    : cards[service] || cards.general;
  const logo = new URL("/Logo/arees-integrated-solutions-logo.png", url.origin).toString();

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "62px 76px", color: "#fffdf7", background: "linear-gradient(125deg,#071f1d 0%,#0d3b34 58%,#185449 100%)", fontFamily: "sans-serif", direction: "rtl" }}>
      <div style={{ display: "flex", flexDirection: "column", width: 850, gap: 22 }}>
        <div style={{ display: "flex", color: "#e8cc85", fontSize: 25, fontWeight: 700 }}>شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة</div>
        <div style={{ display: "flex", width: 130, height: 4, background: "#d4af37" }} />
        <div style={{ display: "flex", fontSize: 58, lineHeight: 1.25, fontWeight: 900 }}>{card.title}</div>
        <div style={{ display: "flex", color: "#ead9ad", fontSize: 30 }}>{card.description}</div>
        <div style={{ display: "flex", color: "#ffffff", fontSize: 25 }}>للتواصل: 0580091220</div>
      </div>
      <div style={{ display: "flex", width: 230, height: 230, padding: 18, borderRadius: 24, background: "#ffffff", alignItems: "center", justifyContent: "center" }}>
        <img src={logo} width="194" height="194" alt="شعار شركة أريس للحلول المتكاملة" style={{ objectFit: "contain" }} />
      </div>
    </div>,
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } },
  );
}
