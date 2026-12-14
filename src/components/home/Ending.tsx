"use client";
/**
 * 05 · Thanks — sunset (ref 14's "Thanks for watching"). The day closes: the
 * sun arc returns, Polaris appears in the sky (WebGL, world.star), and the
 * contact details sit on one warm card. "Watch the day again" scrolls back
 * up to the morning.
 */
import { useState } from "react";
import { copy } from "@/content/copy";
import type { Profile } from "@/content/types";
import { Scribble } from "@/effects/Scribble";
import { Sparkle } from "@/effects/Sparkle";
import { SplitRise } from "@/effects/SplitRise";
import { LeaveStar } from "@/effects/LeaveStar";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { useSmoothScroll } from "@/lib/motion/SmoothScroll";

const chapter = HOME_CHAPTERS[5];

export function Ending({
  profile,
  years,
  starsOn = false,
}: {
  profile: Pick<Profile, "name" | "contactEmail" | "socials" | "location" | "resumeUrl">;
  /** e.g. "2024–2026", from the projects. */
  years: string;
  /** Visitors may hang a star in the sky (Settings: visitor stars + secret page on). */
  starsOn?: boolean;
}) {
  const { scrollTo } = useSmoothScroll();
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
  };

  return (
    <SkySection
      id={chapter.id}
      world={chapter.world}
      aria-labelledby="ending-title"
      className="relative flex min-h-[100svh] flex-col px-4 pt-[20svh] pb-20 text-[var(--on-sky)] md:px-12 md:pb-24"
    >
      <p className="meta-label sky-halo opacity-80">
        {chapter.number} / {chapter.title}
      </p>

      <div className="relative mt-4">
        <SplitRise
          as="h2"
          text={copy.ending.title}
          trigger={`#${chapter.id}`}
          className="inline text-[clamp(3.4rem,9.5vw,9.5rem)] leading-[0.9] font-semibold tracking-[-0.04em] drop-shadow-[0_2px_30px_rgb(51_64_127/0.35)]"
        />
        <span aria-hidden className="serif-accent ml-2 inline-block rotate-6 text-[clamp(2.6rem,7vw,7rem)] leading-[0.9] opacity-90">
          {copy.ending.smile}
        </span>
        <Sparkle size={22} delay={0.3} className="absolute -top-6 left-[38%] text-white" />
        <Sparkle size={14} delay={1.4} className="absolute top-1/3 right-[12%] text-white" />
      </div>

      <div className="mt-10 grid gap-6 md:mt-14 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
        <p className="max-w-xl text-xl leading-snug sky-halo md:text-2xl">
          {copy.ending.lead}
        </p>

        {/* Contact card: glass, the one place to act. Buttons on it are solid (no glass on glass). */}
        <div className="glass p-6 text-ink md:p-7">
          <p className="meta-label text-ink-soft">{copy.ending.emailLabel}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${profile.contactEmail}`}
              className="inline-block py-1.5 text-xl font-semibold break-all underline decoration-sun-600/60 decoration-2 underline-offset-4 transition-[text-decoration-color] hover:decoration-sun-600 md:text-2xl"
            >
              {profile.contactEmail}
            </a>
            <button type="button" onClick={copyEmail} className="btn-soft" aria-live="polite">
              {copied && (
                <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 text-grass-700" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3.5 8.5l3 3 6-7" />
                </svg>
              )}
              {copied ? copy.ending.copied : copy.ending.copy}
            </button>
          </div>

          {(profile.socials.length > 0 || profile.resumeUrl) && (
            <>
              <p className="meta-label mt-6 text-ink-soft">{copy.ending.elsewhere}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {profile.socials.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-pill bg-ink px-3.5 py-1.5 text-sm font-medium text-white transition duration-(--dur-base) ease-soft hover:-translate-y-0.5 hover:bg-sky-900 active:scale-[0.97]"
                    >
                      {s.label}
                      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M5 11 11 5M6 5h5v5" />
                      </svg>
                    </a>
                  </li>
                ))}
                {profile.resumeUrl && (
                  <li>
                    <a
                      href={profile.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-pill border border-ink/20 bg-white px-3.5 py-1.5 text-sm font-medium text-ink transition duration-(--dur-base) ease-soft hover:-translate-y-0.5 hover:border-ink/50 active:scale-[0.97]"
                    >
                      {copy.ending.resume}
                      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M8 3v8M4.5 7.5 8 11l3.5-3.5M3.5 13.5h9" />
                      </svg>
                    </a>
                  </li>
                )}
              </ul>
            </>
          )}
          {starsOn && <LeaveStar />}
        </div>
      </div>

      <div className="mt-auto pt-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-end gap-2">
            <p className="serif-accent sky-halo text-lg opacity-90 md:text-xl">{copy.ending.starNote}</p>
            <Scribble mark="underline" className="mb-1 hidden h-4 w-24 -rotate-12 opacity-80 md:block" />
          </div>
          <button
            type="button"
            onClick={() => scrollTo(0)}
            className="glass-thin glass-dark group inline-flex items-center gap-2 rounded-pill px-4 py-2 text-sm font-medium"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4 transition-transform duration-(--dur-slow) ease-soft group-hover:-rotate-180" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.5h2.5" />
            </svg>
            {copy.ending.again}
          </button>
        </div>
        <p className="meta-label sky-halo mt-8 border-t border-white/25 pt-4 opacity-80">
          {copy.ending.footer(years, profile.name, profile.location)}
        </p>
      </div>
    </SkySection>
  );
}
