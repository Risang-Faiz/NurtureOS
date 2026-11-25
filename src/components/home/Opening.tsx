"use client";
/**
 * 00 · Opening — we arrive high in the sky above a sea of clouds (ref 1).
 * The sky "opens" (a white veil lifts), the sun arc draws itself, and a
 * greeting uses the owner's real local time: "Good evening / from Jakarta".
 * The hill keeps its own clock on the arc (it always starts at morning).
 */
import { copy } from "@/content/copy";
import type { Profile } from "@/content/types";
import { Scribble } from "@/effects/Scribble";
import { SunArc } from "@/effects/SunArc";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { partOfDay, useLocalClock } from "@/lib/use-local-clock";

const chapter = HOME_CHAPTERS[0];

export function Opening({ profile }: { profile: Pick<Profile, "name" | "location" | "timezone"> }) {
  const clock = useLocalClock(profile.timezone);
  const greeting = clock ? copy.greeting[partOfDay(clock.hour)] : copy.greeting.fallback;

  return (
    <SkySection
      id={chapter.id}
      world={chapter.world}
      aria-label={chapter.title}
      className="relative flex h-[100svh] flex-col px-6 py-6 text-[var(--on-sky)] md:px-12 md:py-8"
    >
      <SunArc todayLabel={copy.opening.today} />

      {/* "The sky opens": a soft veil that lifts on first load. */}
      <div aria-hidden className="sky-veil pointer-events-none fixed inset-0 z-50 bg-[#eef3fb]" />

      <header className="rise-in meta-label flex items-center justify-between" style={{ animationDelay: "0.9s" }}>
        <span>{profile.name}</span>
        <span className="rounded-pill bg-white/15 px-3 py-1 tabular-nums backdrop-blur-sm">
          {clock ? copy.opening.localTime(clock.text, profile.location) : profile.location}
        </span>
        <span className="hidden md:inline">
          {chapter.number} / {chapter.title}
        </span>
      </header>

      {/* Sits inside the dome of the sun arc, above the cloud sea. */}
      <div className="mt-[24svh] text-center">
        <p className="rise-in text-2xl font-semibold tracking-tight md:text-3xl" style={{ animationDelay: "1.1s" }}>
          {greeting}
        </p>
        <p
          className="rise-in text-2xl font-semibold tracking-tight opacity-55 md:text-3xl"
          style={{ animationDelay: "1.25s" }}
        >
          {copy.greeting.from(profile.location)}
        </p>
      </div>

      {/* Over the bright cloud sea: dark ink, not white. */}
      <div
        className="rise-in mt-auto flex flex-col items-center gap-1 pb-2 text-sky-900"
        style={{ animationDelay: "2.4s" }}
      >
        <p className="serif-accent text-xl md:text-2xl">{copy.opening.scrollCue}</p>
        <Scribble mark="arrowDown" className="bob h-14 w-10 opacity-80" delay={2.8} />
      </div>
    </SkySection>
  );
}
