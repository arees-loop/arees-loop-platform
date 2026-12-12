import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "أريس للسفر والسياحة في السعودية | رحلات وتجارب ووجهات",
  description: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة. رحلات الطيران والبواخر والفنادق والتأشيرات والبرامج السياحية. للتواصل: 0580091220.",
  path: "/",
  image: "/Logo/arees-company-logo.png",
  imageWidth: 1200,
  imageHeight: 630,
  imageType: "image/png",
  imageAlt: "الشعار الرسمي لأريس ترافل للسفر والسياحة",
  index: true,
});

export default function HomePage() {
  return <HomeClient />;
}
