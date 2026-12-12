import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "الخدمات والتجارب السياحية | أريس للسفر والسياحة",
  description: "اكتشف الخدمات والتجارب السياحية المعتمدة والمنشورة عبر أريس للسفر والسياحة.",
  path: "/services",
  image: "/api/og/share?service=services",
  imageWidth: 1734,
  imageHeight: 907,
  imageType: "image/png",
  imageAlt: "الخدمات والتجارب السياحية عبر أريس للسفر والسياحة",
});

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
