/** The public origin of the site, for absolute URLs in metadata (OG images). */
export function siteUrl(): URL {
  if (process.env.SITE_URL) return new URL(process.env.SITE_URL);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return new URL("http://localhost:3000");
}

/** The site's name in titles and share cards (the package / project name). */
export const SITE_NAME = "Polaris";
