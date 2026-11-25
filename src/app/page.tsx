/**
 * Home — one long scroll; scroll = time of day.
 * Built section by section in Phase 2. Chapters not built yet render as empty
 * placeholders so the whole morning → sunset journey can still be scrolled.
 */
import { Hero } from "@/components/home/Hero";
import { Opening } from "@/components/home/Opening";
import { getProfile } from "@/content";
import { timeLabel } from "@/engine/palette";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

export default async function Home() {
  const profile = await getProfile();

  return (
    <main>
      <Opening profile={profile} />
      <Hero profile={profile} />

      {HOME_CHAPTERS.slice(2).map((c) => (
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
