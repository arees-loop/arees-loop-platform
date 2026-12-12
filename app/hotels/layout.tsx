import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "حجوزات الفنادق والعروض | أريس للسفر والسياحة",
  description: "استكشف عروض الفنادق واطلب حجز إقامتك عبر أريس للسفر والسياحة بسهولة.",
  path: "/hotels",
  image: "/Image/hero/arees-hotel-banner.webp",
  imageWidth: 2048,
  imageHeight: 682,
  imageType: "image/webp",
  imageAlt: "عروض وحجوزات الفنادق عبر أريس للسفر والسياحة",
});

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
