import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({ title: "دليل المرشدين السياحيين", description: "تعرّف على المرشدين السياحيين وخدماتهم عبر شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة. للتواصل: 0580091220.", path: "/guides/directory", image: "/Image/guides/arees-guide-portrait-man.jpg", imageWidth: 1200, imageHeight: 630, imageType: "image/jpeg", imageAlt: "دليل المرشدين السياحيين في أريس", index: true });

export default function GuidesDirectoryLayout({ children }: Readonly<{ children: React.ReactNode }>) { return children; }
