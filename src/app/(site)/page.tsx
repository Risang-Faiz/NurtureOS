/**
 * Home — one long scroll; scroll = time of day.
 * Opening (morning, above the clouds) → Hello → Contents (noon) → About
 * (afternoon) → Work (golden hour) → Thanks (sunset, Polaris appears).
 * Secret: click the sun 7 times or type "polaris" → the night page.
 */
import { About } from "@/components/home/About";
import { Contents } from "@/components/home/Contents";
import { Ending } from "@/components/home/Ending";
import { Hero } from "@/components/home/Hero";
import { Opening } from "@/components/home/Opening";
import { SayHi } from "@/components/home/SayHi";
import { Work } from "@/components/home/Work";
import { getFeaturedProjects, getProfile, getProjects, getSettings } from "@/content";
import { SecretEgg } from "@/effects/SecretEgg";
import { SunDrag } from "@/effects/SunDrag";
import { experiments } from "@/lib/experiments";
import { SITE_NAME, siteUrl } from "@/lib/site-url";
import { clip, plain } from "@/lib/text";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  const title = `${profile.name} · ${plain(profile.headline)}`;
  const description = clip(plain(profile.bio), 160);
  // The share picture comes from ./opengraph-image.tsx.
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: { type: "profile", siteName: SITE_NAME, title, description },
  };
}

function yearRange(years: number[]) {
  if (years.length === 0) return "";
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min}–${max}`;
}

export default async function Home() {
  const [profile, projects, featured, settings] = await Promise.all([
    getProfile(),
    getProjects(),
    getFeaturedProjects(),
    getSettings(),
  ]);
  const years = yearRange(projects.map((p) => p.year));

  // Who this site is about, for search engines (schema.org Person).
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    description: plain(profile.headline),
    url: siteUrl().toString(),
    homeLocation: profile.location,
    sameAs: profile.socials.map((s) => s.url).filter((u) => /^https?:\/\//.test(u)),
  };

  return (
    <main>
      <script
        type="application/ld+json"
        // Escape "<" so content can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
      />
      <SayHi />
      {settings.secretEnabled && <SecretEgg path={settings.secretPath} />}
      {experiments.sunDrag && <SunDrag />}
      <Opening profile={profile} />
      <Hero profile={profile} />
      <Contents name={profile.name} years={years} projectCount={projects.length} text={settings.contents} />
      <About profile={profile} />
      <Work projects={featured} />
      <Ending profile={profile} years={years} starsOn={settings.starsEnabled && settings.secretEnabled} />
    </main>
  );
}
