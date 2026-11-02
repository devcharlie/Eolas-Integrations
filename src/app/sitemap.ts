import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://eolasintegrations.com";
  return ["", "/services", "/industries", "/about", "/insights", "/consultation"].map(path => ({
    url: `${base}${path}`, lastModified: new Date(), changeFrequency: path === "" ? "weekly" : "monthly", priority: path === "" ? 1 : 0.7
  }));
}
