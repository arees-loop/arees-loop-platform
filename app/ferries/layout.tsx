import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "حجوزات البواخر والعروض | أريس للسفر والسياحة",
  description: "اطّلع على عروض البواخر المتاحة وأرسل طلب الحجز عبر أريس للسفر والسياحة.",
  path: "/ferries",
  image: "/Image/hero/arees-ferry-banner.webp",
  imageWidth: 2048,
  imageHeight: 682,
  imageType: "image/webp",
  imageAlt: "حجوزات وعروض البواخر عبر أريس للسفر والسياحة",
});

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
