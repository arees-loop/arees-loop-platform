import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { buildPageMetadata } from "@/lib/seo-metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "أريس للسفر والسياحة في السعودية | رحلات وتجارب ووجهات",
  description: "اكتشف واحجز الرحلات والتجارب السياحية في السعودية مع أريس للسفر والسياحة. وجهات مميزة وخدمات سفر في منصة واحدة.",
  path: "/",
  image: "/icons/arees-travel-icon-512.png",
  imageWidth: 512,
  imageHeight: 512,
  imageType: "image/png",
  imageAlt: "الشعار الرسمي لأريس ترافل للسفر والسياحة",
  index: true,
});

export default function HomePage() {
  return <HomeClient />;
}
