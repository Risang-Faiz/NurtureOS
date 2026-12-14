"use client";
/**
 * 02 · Contents — the spinning record table of contents (ref 14).
 * Noon. The clouds have drifted off; the record floats in the open sky.
 * Two ways in: the record (hover a groove, click to jump) and a plain numbered
 * list, which is the accessible / keyboard path. Both drive the same tonearm.
 *
 * Experiment contentsPeek (docs/experiments.md): while a chapter is hovered or
 * focused, the sky slowly leans toward that chapter's hour (worldStore.setPeek)
 * and eases back when let go. Daylight only (the store clamps it), mouse only,
 * off for reduced motion; scrolling away lets go. Dragging the record still
 * turns the day on top of it.
 */
import { useEffect, useRef, useState } from "react";
import { copy } from "@/content/copy";
import type { ContentsText } from "@/content/types";
import { music, useMusic } from "@/effects/music";
import { RecordIndex, type RecordEntry } from "@/effects/RecordIndex";
import { Scribble } from "@/effects/Scribble";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { worldStore } from "@/engine/world-store";
import { experiments } from "@/lib/experiments";
import { gsap } from "@/lib/motion/gsap";
import { DUR } from "@/lib/motion/tokens";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { useSmoothScroll } from "@/lib/motion/SmoothScroll";

const MUSIC = experiments.recordMusic;

const chapter = HOME_CHAPTERS[2];
const LISTED = ["hero", "about", "work", "ending"] as const;

/** The owner's words from /admin -> Settings, each falling back to the default in copy.ts. */
function words(text: ContentsText) {
  const pick = (v: string | undefined, fallback: string) => (v && v.trim() ? v.trim() : fallback);
  return {
    title: pick(text.title, copy.contents.title),
    intro: pick(text.intro, copy.contents.intro),
    entries: LISTED.map((id): RecordEntry => {
      const c = HOME_CHAPTERS.find((x) => x.id === id)!;
      return { id, number: c.number, title: c.title, line: pick(text.chapters?.[id], copy.contents.chapters[id]) };
    }),
  };
}

/** Experiment contentsPeek: lean the sky toward the hovered chapter's hour. */
function usePeek(active: string | null, release: () => void) {
  const peek = useRef({ t: 0, amount: 0 });
  const releaseRef = useRef(release);
  useEffect(() => {
    releaseRef.current = release;
  });

  useEffect(() => {
    if (!experiments.contentsPeek || prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const p = peek.current;
    const apply = () => worldStore.setPeek(p.t, p.amount);
    const target = active ? HOME_CHAPTERS.find((c) => c.id === active)?.world.t : undefined;
    if (target === undefined) {
      gsap.to(p, { amount: 0, duration: DUR.scene, ease: "drift", overwrite: true, onUpdate: apply });
      return;
    }
    if (p.amount < 0.01) p.t = target;
    gsap.to(p, { t: target, amount: 1, duration: DUR.scene, ease: "drift", overwrite: true, onUpdate: apply });

    // Scrolling away from the list lets go (no mouseleave fires until the mouse moves).
    const y0 = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - y0) > 120) releaseRef.current();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [active]);

  useEffect(
    () => () => {
      gsap.killTweensOf(peek.current);
      worldStore.setPeek(0, 0);
    },
    [],
  );
}

export function Contents({
  name,
  years,
  projectCount,
  text = {},
}: {
  name: string;
  years: string;
  projectCount: number;
  text?: ContentsText;
}) {
  const { title, intro, entries: ENTRIES } = words(text);
  const [active, setActive] = useState<string | null>(null);
  const record = useMusic();
  const musicOn = record.status === "playing" || record.status === "loading";
  const { scrollTo } = useSmoothScroll();
  const go = (id: string) => scrollTo(`#${id}`);
  usePeek(active, () => setActive(null));

  return (
    <SkySection
      id={chapter.id}
      world={chapter.world}
      aria-labelledby="contents-title"
      className="relative flex min-h-[115svh] flex-col px-6 pt-[10svh] pb-[30svh] text-[var(--on-sky)] md:px-12"
    >
      {/* Phone: title, record, list. Desktop: title + list left, record right. */}
      <div
        className={`grid flex-1 content-center gap-x-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:grid-rows-[auto_auto] ${
          MUSIC ? "gap-y-16 md:gap-y-8" : "gap-y-8" // room for the "now playing" caption on phones
        }`}
      >
        <div className="md:self-end">
          <p className="meta-label sky-halo opacity-80">
            {chapter.number} / {chapter.title}
          </p>
          <h2 id="contents-title" className="text-headline sky-halo mt-3 font-semibold">
            <span className="mr-1 align-top text-[0.55em]">*</span>
            {title}
            <span className="ml-1">{copy.contents.smile}</span>
          </h2>
          <Scribble mark="underline" className="mt-1 h-4 w-48 opacity-80" />
          <p className="mt-5 max-w-sm text-lg leading-snug sky-halo opacity-90">{intro}</p>
        </div>

        <RecordIndex
          entries={ENTRIES}
          activeId={active}
          onHover={setActive}
          onSelect={go}
          dragHint={copy.contents.dragHint}
          className="mx-auto aspect-square w-full max-w-[min(640px,78svh)] md:col-start-2 md:row-span-2 md:row-start-1 md:self-center"
        />

        {/* On phones the list sits over the grass: a soft shadow keeps it readable. */}
        <div className="drop-shadow-[0_1px_8px_rgb(15_26_43/0.35)] md:self-start md:drop-shadow-none">
          <nav aria-label={copy.contents.navLabel}>
            <ol className="space-y-1">
              {ENTRIES.map((e) => (
                <li key={e.id}>
                  <a
                    href={`#${e.id}`}
                    onClick={(ev) => {
                      ev.preventDefault();
                      go(e.id);
                    }}
                    onMouseEnter={() => setActive(e.id)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(e.id)}
                    onBlur={() => setActive(null)}
                    className={`group flex items-baseline gap-4 rounded-xl px-3 py-2 -mx-3 transition-colors duration-(--dur-quick) ease-soft hover:bg-white/10 active:bg-white/20 ${
                      active === e.id ? "bg-white/10" : ""
                    }`}
                  >
                    <span className="meta-label w-6 opacity-70 tabular-nums">{e.number}</span>
                    <span className="text-xl font-semibold">{e.title}</span>
                    <span className="serif-accent text-lg opacity-75 transition-opacity duration-(--dur-quick) group-hover:opacity-100">{e.line}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          {MUSIC && record.track && (
            <button
              type="button"
              aria-pressed={musicOn}
              aria-label={musicOn ? copy.contents.music.pauseLabel(record.track.title) : copy.contents.music.playLabel(record.track.title)}
              onClick={() => music.toggle()}
              className="group -mx-3 mt-2 flex items-baseline gap-4 rounded-xl px-3 py-1.5 transition-colors duration-(--dur-quick) ease-soft hover:bg-white/10 active:bg-white/20"
            >
              <span aria-hidden className="meta-label w-6 opacity-70">
                ♪
              </span>
              <span className="serif-accent text-base opacity-80 transition-opacity duration-(--dur-quick) group-hover:opacity-100">
                {musicOn ? copy.contents.music.stop : copy.contents.music.play}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Sits low, in the bright haze or over the grass: cobalt ink with a light glow reads on both. */}
      <div className="meta-label mt-10 flex flex-wrap justify-between gap-x-8 gap-y-2 text-sky-900 [text-shadow:0_0_10px_rgb(255_255_255/0.7)]">
        <span>{name}</span>
        <span>{copy.contents.meta.portfolio}</span>
        <span>{copy.contents.meta.projects(projectCount)}</span>
        <span className="tabular-nums">{years}</span>
      </div>
    </SkySection>
  );
}
