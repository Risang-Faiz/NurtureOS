/**
 * robots.txt — everything public may be crawled except the backstage and the
 * dev preview. The secret page is NOT listed here (that would give it away);
 * it carries its own noindex instead.
 */
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/tokens", "/preview"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
