/**
 * Home — one long scroll; scroll = time of day.
 * Built section by section in Phase 2. Chapters not built yet render as empty
 * placeholders so the whole morning → sunset journey can still be scrolled.
 */
import { About } from "@/components/home/About";
import { Contents } from "@/components/home/Contents";
import { Work } from "@/components/home/Work";
import { Hero } from "@/components/home/Hero";
import { Opening } from "@/components/home/Opening";
import { getFeaturedProjects, getProfile, getProjects } from "@/content";
import { timeLabel } from "@/engine/palette";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

function yearRange(years: number[]) {
  if (years.length === 0) return "";
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min}–${max}`;
}

export default async function Home() {
  const [profile, projects, featured] = await Promise.all([getProfile(), getProjects(), getFeaturedProjects()]);

  return (
    <main>
      <Opening profile={profile} />
      <Hero profile={profile} />
      <Contents
        name={profile.name}
        years={yearRange(projects.map((p) => p.year))}
        projectCount={projects.length}
      />

      <About profile={profile} />
      <Work projects={featured} />

      {HOME_CHAPTERS.slice(5).map((c) => (
        <SkySection
          key={c.id}
          id={c.id}
          world={c.world}
          aria-label={c.title}
          className="relative flex min-h-[110svh] flex-col justify-between px-6 py-8 text-[var(--on-sky)] md:px-12"
        >
          <div className="meta-label flex justify-between opacity-80">
            <span>
              {c.number} / {c.title}
            </span>
            <span>{timeLabel(c.world.t)}</span>
          </div>
          <p className="meta-label opacity-60">Coming next in Phase 2</p>
        </SkySection>
      ))}
    </main>
  );
}
