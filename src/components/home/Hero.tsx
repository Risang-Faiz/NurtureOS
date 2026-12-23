/**
 * 01 · Hello (Hero) — the name, huge in the sky (ref 2's "Monday").
 * While this section scrolls in, the cloud bank slices into strips and we drop
 * down to the grass; the scene then holds (sticky) so the moment can breathe.
 * Vertical labels on the strips come from the profile's skills.
 */
import { Emphasis } from "@/components/Emphasis";
import type { Profile } from "@/content/types";
import { CloudSliceOverlay } from "@/effects/CloudSliceOverlay";
import { SplitRise } from "@/effects/SplitRise";
import { SundialText } from "@/effects/SundialName";
import { HERO_LATE, HOME_CHAPTERS } from "@/engine/schedule";
import { SkyPoint, SkySection } from "@/engine/SkySection";
import { experiments } from "@/lib/experiments";

const chapter = HOME_CHAPTERS[1];

export function Hero({ profile }: { profile: Pick<Profile, "name" | "headline" | "skills"> }) {
  if (experiments.sundialName) return <SundialHero profile={profile} />;
  return (
    <SkySection id={chapter.id} world={chapter.world} aria-label={chapter.title} className="relative h-[200svh]">
      <CloudSliceOverlay labels={profile.skills} />

      <div className="sticky top-0 flex h-[100svh] flex-col px-6 pt-[11svh] text-[var(--on-sky)] md:px-12">
        <p className="meta-label opacity-80">
          {chapter.number} / {chapter.title}
        </p>
        <SplitRise
          as="h1"
          text={profile.name}
          trigger={`#${chapter.id}`}
          className="text-display mt-3 -ml-[0.04em] font-semibold drop-shadow-[0_2px_24px_rgb(10_42_143/0.18)]"
        />
        <p className="mt-5 max-w-md text-lg leading-snug font-medium drop-shadow-[0_1px_10px_rgb(10_42_143/0.45)] md:text-xl">
          <Emphasis text={profile.headline} />
        </p>
      </div>
    </SkySection>
  );
}

/** Prototype: the name stands in the meadow (effects/SundialName) instead of floating in the sky. */
function SundialHero({ profile }: { profile: Pick<Profile, "name" | "headline" | "skills"> }) {
  return (
    <section id={chapter.id} aria-label={chapter.title} className="relative h-[200svh]">
      <SundialText text={profile.name} />
      <SkyPoint world={chapter.world} top="50svh" />
      <SkyPoint world={HERO_LATE} top="calc(100% - 50svh)" />
      {/* Back in the ground before the Contents arrive. */}
      <SkyPoint world={{ name: 0 }} top="calc(100% - 5svh)" />

      <div className="sticky top-0 flex h-[100svh] flex-col px-6 pt-[11svh] text-[var(--on-sky)] md:px-12">
        <p className="meta-label opacity-80">
          {chapter.number} / {chapter.title}
        </p>
        <div data-name-title>
          <SplitRise as="h1" text={profile.name} trigger={`#${chapter.id}`} className="text-display mt-3 -ml-[0.04em] font-semibold" />
        </div>
        <p className="absolute top-[14svh] right-6 left-6 max-w-md text-lg md:right-12 md:left-auto md:text-right leading-snug font-medium drop-shadow-[0_1px_10px_rgb(10_42_143/0.45)] md:text-xl">
          <Emphasis text={profile.headline} />
        </p>
      </div>
    </section>
  );
}
