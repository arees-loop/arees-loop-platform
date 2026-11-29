import type { MetadataRoute } from "next";

const SITE_URL = "https://www.areestravel-ksa.com";

const pages = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/discover?type=experiences", priority: 0.9, changeFrequency: "weekly" },
  { path: "/flights", priority: 0.8, changeFrequency: "monthly" },
  { path: "/ferries", priority: 0.8, changeFrequency: "monthly" },
  { path: "/hotels", priority: 0.8, changeFrequency: "weekly" },
  { path: "/visas", priority: 0.8, changeFrequency: "monthly" },
  { path: "/international-driving-license", priority: 0.7, changeFrequency: "monthly" },
  { path: "/guides/directory", priority: 0.7, changeFrequency: "weekly" },
] as const satisfies ReadonlyArray<{
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}>;

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map(({ path, ...metadata }) => ({
    url: new URL(path, SITE_URL).toString(),
    ...metadata,
  }));
}
