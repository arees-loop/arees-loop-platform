import type { Metadata } from "next";

const SITE_URL = "https://www.areestravel-ksa.com";
const SITE_NAME = "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة";
const CONTACT = " للتواصل: 0580091220.";
const DYNAMIC_PAGE_IMAGE_PATHS = [/^\/(flights|ferries|hotels|visas)$/, /^\/hotels\/[^/]+$/, /^\/international-driving-license$/, /^\/services\/[^/]+$/, /^\/visas\/[^/]+$/];

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageType: "image/png" | "image/webp" | "image/jpeg";
  imageAlt: string;
  index?: boolean;
};

export function buildPageMetadata({
  title,
  description,
  path,
  image,
  imageWidth,
  imageHeight,
  imageType,
  imageAlt,
  index = false,
}: PageMetadataInput): Metadata {
  const pageTitle = title
    .replace(/\s*\|\s*Arees Loop$/i, "")
    .replace(/Arees Loop/gi, "أريس للسفر والسياحة")
    .replace(/أريس لوب/g, "أريس للسفر والسياحة");
  const cleanedDescription = description
    .replace(/Arees Loop/gi, "أريس للسفر والسياحة")
    .replace(/أريس لوب/g, "أريس للسفر والسياحة");
  const pageDescription = cleanedDescription.includes("0580091220") ? cleanedDescription : `${cleanedDescription.trim()}${CONTACT}`;
  const pageImageAlt = imageAlt
    .replace(/Arees Loop/gi, "أريس للسفر والسياحة")
    .replace(/أريس لوب/g, "أريس للسفر والسياحة");
  const routePath = path.split("?")[0];
  const service = routePath.split("/").filter(Boolean)[0] || "general";
  const query = new URLSearchParams(path.split("?")[1] || "");
  const imageQuery = new URLSearchParams(image.split("?")[1] || "");
  const category = query.get("type") || imageQuery.get("type");
  const useBrandedImage = !DYNAMIC_PAGE_IMAGE_PATHS.some((pattern) => pattern.test(routePath));
  const imageUrl = new URL(
    useBrandedImage
      ? `/api/og/share?service=${encodeURIComponent(service)}${category ? `&type=${encodeURIComponent(category)}` : ""}`
      : image,
    SITE_URL,
  ).toString();
  const pageUrl = new URL(path, SITE_URL).toString();

  return {
    title: pageTitle,
    description: pageDescription,
    alternates: { canonical: pageUrl },
    robots: {
      index,
      follow: index,
      googleBot: { index, follow: index },
    },
    openGraph: {
      type: "website",
      locale: "ar_SA",
      url: pageUrl,
      siteName: SITE_NAME,
      title: pageTitle,
      description: pageDescription,
      images: [{ url: imageUrl, width: useBrandedImage ? 1200 : imageWidth, height: useBrandedImage ? 630 : imageHeight, type: useBrandedImage ? "image/png" : imageType, alt: pageImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: pageDescription,
      images: [imageUrl],
    },
  };
}
