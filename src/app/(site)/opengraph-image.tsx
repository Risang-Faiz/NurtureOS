/** Share picture for the home page (and anything below it without its own). */
import { getProfile } from "@/content";
import { copy } from "@/content/copy";
import { hillCard, OG_SIZE } from "@/lib/og";

export const alt = copy.og.homeAlt;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const profile = await getProfile();
  return hillCard({
    sky: 0,
    meta: copy.og.homeMeta(profile.location),
    title: profile.name,
    lead: profile.headline,
    footer: copy.og.footer(profile.name),
  });
}
