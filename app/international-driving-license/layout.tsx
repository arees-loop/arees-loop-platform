import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({ title: "الرخصة الدولية", description: "خدمة الرخصة الدولية من شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة. للتواصل: 0580091220.", path: "/international-driving-license", image: "/Image/hero/arees-driving-license-banner.webp", imageWidth: 2048, imageHeight: 682, imageType: "image/webp", imageAlt: "خدمة الرخصة الدولية من أريس", index: true });

export default function InternationalDrivingLicenseLayout({ children }: Readonly<{ children: React.ReactNode }>) { return children; }
