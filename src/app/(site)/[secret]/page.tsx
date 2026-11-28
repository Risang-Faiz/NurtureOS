/**
 * The secret night page. Its address comes from SiteSettings.secretPath
 * ("night" by default) and it can be switched off in /admin → Settings.
 * Any other one-segment address, or this one while switched off, is a 404.
 * Found from the home page by clicking the sun 7 times or typing "polaris"
 * (src/effects/SecretEgg.tsx). Never indexed, never in the sitemap.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NightView } from "@/components/night/NightView";
import { getProfile, getSettings, getStars } from "@/content";
import { copy } from "@/content/copy";

export async function generateStaticParams() {
  const settings = await getSettings();
  return [{ secret: settings.secretPath }];
}

/**
 * Blocking on purpose: params are read before anything streams (see below) so
 * a wrong address gets a real 404 status. The secret page itself is still
 * prerendered, so visiting it stays instant.
 */
export const instant = false;

export const metadata: Metadata = {
  title: copy.night.metaTitle,
  robots: { index: false, follow: false },
};

export default async function SecretPage({ params }: PageProps<"/[secret]">) {
  // Awaited outside <Suspense> on purpose: the 404 decision is made before
  // anything streams, so a wrong address gets a real 404 status.
  const { secret } = await params;
  const [settings, profile, stars] = await Promise.all([getSettings(), getProfile(), getStars()]);
  if (!settings.secretEnabled || secret !== settings.secretPath) notFound();
  return <NightView profile={profile} stars={settings.starsEnabled ? stars : []} />;
}
