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
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

const chapter = HOME_CHAPTERS[1];

export function Hero({ profile }: { profile: Pick<Profile, "name" | "headline" | "skills"> }) {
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
