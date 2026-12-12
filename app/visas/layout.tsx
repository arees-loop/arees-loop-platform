import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({ title: "خدمات التأشيرات", description: "خدمات التأشيرات وإجراءات السفر مع شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة. للتواصل: 0580091220.", path: "/visas", image: "/Image/hero/arees-visas-banner.webp", imageWidth: 2048, imageHeight: 682, imageType: "image/webp", imageAlt: "خدمات التأشيرات من أريس", index: true });

export default function VisasLayout({ children }: Readonly<{ children: React.ReactNode }>) { return children; }
