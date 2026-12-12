import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "https://www.areestravel-ksa.com/",
    name: "شركة أريس الحلول المتكاملة المحدودة للسفر والسياحة",
    short_name: "أريس للسفر",
    description: "خدمات السفر والسياحة والتجارب والحجوزات من أريس للسفر والسياحة.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    orientation: "portrait",
    lang: "ar",
    dir: "rtl",
    icons: [
      {
        src: "/Logo/arees-integrated-solutions-logo.png",
        sizes: "1080x1080",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/Logo/arees-integrated-solutions-logo.png",
        sizes: "1080x1080",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
