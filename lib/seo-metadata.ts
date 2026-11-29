import type { Metadata } from "next";

const SITE_URL = "https://www.areestravel-ksa.com";
const SITE_NAME = "أريس للسفر والسياحة";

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
    .replace(/Arees Loop/gi, "Arees Travel")
    .replace(/أريس لوب/g, "أريس للسفر والسياحة");
  const pageDescription = description
    .replace(/Arees Loop/gi, "Arees Travel")
    .replace(/أريس لوب/g, "أريس للسفر والسياحة");
  const pageImageAlt = imageAlt
    .replace(/Arees Loop/gi, "Arees Travel")
    .replace(/أريس لوب/g, "أريس للسفر والسياحة");
  const imageUrl = new URL(image, SITE_URL).toString();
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
      images: [{ url: imageUrl, width: imageWidth, height: imageHeight, type: imageType, alt: pageImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: pageDescription,
      images: [imageUrl],
    },
  };
}
