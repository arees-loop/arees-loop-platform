import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "https://www.areestravel-ksa.com/",
    name: "Arees Travel",
    short_name: "Arees Travel",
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
        src: "/icons/arees-travel-icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/arees-travel-icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
