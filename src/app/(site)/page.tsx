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

  return (
    <main>
      <SayHi />
      {settings.secretEnabled && <SecretEgg path={settings.secretPath} />}
      <Opening profile={profile} />
      <Hero profile={profile} />
      <Contents name={profile.name} years={years} projectCount={projects.length} />
      <About profile={profile} />
      <Work projects={featured} />
      <Ending profile={profile} years={years} />
    </main>
  );
}
