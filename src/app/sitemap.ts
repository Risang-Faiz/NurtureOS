/**
 * sitemap.xml — the home page and every published project. The secret page,
 * /admin, /login and /tokens are left out on purpose.
 */
import type { MetadataRoute } from "next";
import { getProjects } from "@/content";
import { siteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const projects = await getProjects();
  const newest = projects.reduce((d, p) => (p.updatedAt > d ? p.updatedAt : d), "");
  return [
    { url: new URL("/", base).toString(), lastModified: newest || undefined, changeFrequency: "monthly", priority: 1 },
    ...projects.map((p) => ({
      url: new URL(`/work/${p.slug}`, base).toString(),
      lastModified: p.updatedAt,
      changeFrequency: "yearly" as const,
      priority: 0.8,
    })),
  ];
}
