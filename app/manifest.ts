import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    // Keep the original production app identity while making it origin-relative.
    id: "/",
    name: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة",
    short_name: "أريس للسفر",
    description: "خدمات السفر والسياحة والتجارب والحجوزات من أريس للسفر والسياحة.",
    start_url: "/app-launch",
    scope: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    orientation: "portrait",
    lang: "ar",
    dir: "rtl",
    icons: [
      {
        src: "/icons/arees-company-app-icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/arees-company-app-icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
