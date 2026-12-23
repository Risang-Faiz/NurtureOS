"use client";
/**
 * 03 · About — afternoon, standing on the hill. Rounded cards float over the
 * meadow (ref 10): a dark portrait card where the photo assembles from dither
 * crosses (ref 12), a white bio card ("Hi, I'm *Name*"), clear-glass cards for
 * skills and "currently", and a "based in" card with the live local time.
 *
 * Motion: cards rise out of the grass with a small stagger when the section
 * comes into view (once), then drift a few pixels each at their own pace, and
 * lift on hover. Three wrappers keep these transforms from fighting:
 * outer = entrance (GSAP), middle = drift (CSS), inner = hover (CSS).
 */
import { useEffect, useRef, type ReactNode } from "react";
import { Emphasis } from "@/components/Emphasis";
import { copy } from "@/content/copy";
import type { Profile } from "@/content/types";
import { DitherPortrait } from "@/effects/DitherPortrait";
import { Sparkle } from "@/effects/Sparkle";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { onArrival } from "@/lib/arrival";
import { gsap } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { partOfDay, useLocalClock } from "@/lib/use-local-clock";

const chapter = HOME_CHAPTERS[3];

function Card({
  children,
  className = "",
  inner = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  inner?: string;
  delay?: number;
}) {
  return (
    <div data-card className={className}>
      <div className="drift h-full" style={{ animationDelay: `${-delay}s` }}>
        <div
          className={`h-full transition duration-500 ease-soft hover:-translate-y-1.5 hover:shadow-lift ${inner}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function About({
  profile,
}: {
  profile: Pick<Profile, "name" | "bio" | "skills" | "portrait" | "currentStatus" | "location" | "timezone">;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const clock = useLocalClock(profile.timezone);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {}, grid);
    // Landing here directly (/#about): rise as the arrival clouds open, not behind them.
    const off = onArrival(() =>
      ctx.add(() => {
        gsap.from("[data-card]", {
          y: 90,
          opacity: 0,
          duration: 1.2,
          ease: "power3.out",
          stagger: 0.09,
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: grid, start: "top 80%", once: true },
        });
      }),
    );
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return (
    <SkySection
      id={chapter.id}
      world={chapter.world}
      aria-labelledby="about-title"
      className="relative px-4 pt-[14svh] pb-[22svh] md:px-12"
    >
      <p className="meta-label mb-6 text-[var(--on-sky)] opacity-80">
        {chapter.number} / {chapter.title}
      </p>

      <div
        ref={gridRef}
        className="mx-auto grid max-w-6xl grid-cols-2 gap-3 md:grid-cols-12 md:grid-rows-[auto_auto_auto] md:gap-5"
      >
        {/* Portrait: the dark "special moment" card. */}
        <Card className="col-span-2 md:col-span-4 md:row-span-3" delay={0} inner="rounded-card bg-night-900 shadow-card overflow-hidden">
          <div className="relative flex h-full min-h-[420px] flex-col">
            <DitherPortrait src={profile.portrait.url} alt={profile.portrait.alt} liquid className="flex-1" />
            <p className="serif-accent pointer-events-none absolute bottom-4 left-5 text-base text-white/60">
              {copy.about.portraitHint}
            </p>
            <Sparkle size={14} delay={0.4} className="pointer-events-none absolute top-5 right-5 text-white/80" />
          </div>
        </Card>

        {/* Bio */}
        <Card className="col-span-2 md:col-span-8" delay={1.3} inner="frost-card p-6 md:p-8">
          <h2 id="about-title" className="text-headline text-[clamp(2rem,4.2vw,3.6rem)] font-semibold text-ink">
            <Emphasis text={copy.about.title(profile.name)} />
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">{profile.bio}</p>
        </Card>

        {/* Skills */}
        <Card className="col-span-2 md:col-span-5" delay={2.1} inner="frost-card-clear p-6">
          <p className="meta-label opacity-85">{copy.about.skills}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {profile.skills.map((s) => (
              <li
                key={s}
                className="rounded-pill bg-white/85 px-3.5 py-1.5 text-sm font-medium text-ink shadow-sm transition duration-300 ease-soft hover:-translate-y-0.5 hover:bg-white"
              >
                {s}
              </li>
            ))}
          </ul>
        </Card>

        {/* Currently */}
        <Card className="col-span-1 md:col-span-3" delay={0.7} inner="frost-card-clear p-5 md:p-6">
          <p className="meta-label flex items-center gap-2 opacity-85">
            <span className="pulse-dot inline-block size-2 rounded-full bg-grass-300" aria-hidden />
            {copy.about.currently}
          </p>
          <p className="mt-3 text-base leading-snug font-medium md:text-lg">{profile.currentStatus}</p>
        </Card>

        {/* Based in */}
        <Card className="col-span-1 md:col-span-8" delay={2.8} inner="frost-card flex flex-col justify-between p-5 md:flex-row md:items-end md:p-6">
          <div>
            <p className="meta-label text-ink-soft">{copy.about.basedIn}</p>
            <p className="mt-1 text-2xl font-semibold text-ink md:text-3xl">{profile.location}</p>
          </div>
          <p className="serif-accent mt-3 text-lg text-ink-soft md:mt-0">
            {clock ? copy.about.localNow(clock.text) : " "}
            {clock && <span className="sr-only"> ({partOfDay(clock.hour)})</span>}
          </p>
        </Card>
      </div>
    </SkySection>
  );
}
