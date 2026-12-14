/**
 * The secret night page: the same hill after dark (NIGHT_WORLD, t = 1).
 * The sky shader draws the star field and Polaris at full shine; next to the
 * note, Polaris "up close" assembles from dithered pixel crosses (ref 12, the
 * third and last dither moment). The stars visitors left at the Ending
 * (VisitorStars) twinkle around it. One way out: back to the morning.
 * Every word comes from the content layer. Experiment nightCrt: the page
 * switches on like a tube TV on arrival (effects/NightCrt.tsx).
 */
import { Emphasis } from "@/components/Emphasis";
import { TransitionLink } from "@/components/TransitionLink";
import { copy } from "@/content/copy";
import type { Profile, SkyStar } from "@/content/types";
import { DitherPortrait } from "@/effects/DitherPortrait";
import { NightCrt } from "@/effects/NightCrt";
import { Sparkle } from "@/effects/Sparkle";
import { VisitorStars } from "@/effects/VisitorStars";
import { NIGHT_WORLD } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

/** Decoration, not content: the source picture the dithered star is sampled from. */
const STAR_PICTURE = "/night/polaris.svg";

export function NightView({ profile, stars = [] }: { profile: Pick<Profile, "name">; stars?: SkyStar[] }) {
  return (
    <main>
      <NightCrt />
      <VisitorStars stars={stars} />
      <SkySection
        world={NIGHT_WORLD}
        aria-labelledby="night-title"
        className="relative flex min-h-[100svh] items-center px-4 py-[12svh] text-[var(--on-sky)] md:px-12"
      >
        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-16">
          <div className="rise-in">
            <p className="meta-label opacity-75">{copy.night.meta}</p>
            <h1
              id="night-title"
              className="mt-4 text-[clamp(3rem,8.5vw,7.5rem)] leading-[0.9] font-semibold tracking-[-0.045em] text-balance drop-shadow-[0_2px_30px_rgb(7_26_31/0.6)]"
            >
              <Emphasis text={copy.night.title} />
            </h1>
            <p className="mt-8 max-w-xl text-xl leading-snug text-white/90 md:text-2xl">{copy.night.lead}</p>
            <p className="serif-accent mt-6 max-w-lg text-lg leading-snug text-white/70 md:text-xl">{copy.night.note}</p>
            <p className="mt-6 text-sm text-white/60">{copy.night.signoff(profile.name)}</p>
            {stars.length > 0 && <p className="serif-accent mt-2 text-base text-white/60">{copy.night.visitorStars(stars.length)}</p>}
            <TransitionLink
              href="/"
              transitionLabel={copy.night.back}
              className="group mt-10 inline-flex items-center gap-2 rounded-pill border border-white/25 bg-white/10 px-5 py-2.5 font-semibold text-white backdrop-blur-md transition duration-500 ease-soft hover:-translate-y-0.5 hover:bg-white hover:text-ink"
            >
              <Sparkle size={12} className="text-sun-200 transition group-hover:text-sun-600" />
              {copy.night.back}
            </TransitionLink>
          </div>

          <figure className="relative mx-auto w-full max-w-md">
            <div className="overflow-hidden rounded-[2.25rem] border border-white/10 bg-night-900 shadow-lift">
              <DitherPortrait src={STAR_PICTURE} alt={copy.night.starAlt} cell={8} liquid className="aspect-square w-full" />
            </div>
            <figcaption className="serif-accent mt-3 px-2 text-base text-white/60">{copy.night.starCaption}</figcaption>
            <Sparkle size={16} delay={0.6} className="absolute -top-2 -left-2 text-white/80" />
          </figure>
        </div>
      </SkySection>
    </main>
  );
}
