/**
 * Home — Phase 1 skeleton. Each chapter is an empty, full-height section that
 * tells the sky engine what time it is there, so the whole morning → sunset
 * journey can be scrolled and checked. Real sections arrive in Phase 2.
 */
import { getProfile } from "@/content";
import { timeLabel } from "@/engine/palette";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

export default async function Home() {
  const profile = await getProfile();

  return (
    <main>
      {HOME_CHAPTERS.map((c) => (
        <SkySection
          key={c.id}
          id={c.id}
          t={c.t}
          aria-label={c.title}
          className="relative flex min-h-[110svh] flex-col justify-between px-6 py-8 text-[var(--on-sky)] md:px-12"
        >
          <div className="meta-label flex justify-between opacity-80">
            <span>
              {c.number} / {c.title}
            </span>
            <span>{timeLabel(c.t)}</span>
          </div>

          {c.id === "hero" && (
            <h1 className="text-display font-medium">{profile.name}</h1>
          )}

          <p className="meta-label opacity-60">Phase 1 skeleton · scroll to move time</p>
        </SkySection>
      ))}
    </main>
  );
}
