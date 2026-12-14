"use client";
/**
 * The small sound pill, bottom-left on every public page. Off unless the
 * visitor turns it on, or the owner set "sound on by default" in /admin.
 * The visitor's own choice is remembered in this browser (localStorage).
 * Browsers only play sound after a click or key press, so a default-on
 * setting starts the sound at the visitor's first interaction.
 * The sound itself: src/effects/ambience.ts.
 *
 * Experiment recordMusic (effects/music.ts): this pill is the ONE switch for
 * all sound. Sound off fades the record out; while a record plays, the four
 * bars become a live equalizer (~20 fps), and once the record has scrolled
 * out of view the pill widens to "♪ title ❚❚" (a click pauses the music).
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { GlassPill } from "@/components/GlassPill";
import { copy } from "@/content/copy";
import type { Track } from "@/content/types";
import { Ambience } from "@/effects/ambience";
import { music, useMusic } from "@/effects/music";
import { experiments } from "@/lib/experiments";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

const MUSIC = experiments.recordMusic;

const KEY = "polaris-sound";
type Choice = "on" | "off" | null;

const listeners = new Set<() => void>();
function readChoice(): Choice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "on" || v === "off" ? v : null;
  } catch {
    return null;
  }
}
function writeChoice(v: "on" | "off") {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* private mode: the choice just isn't remembered */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}

export function SoundToggle({ defaultOn, tracks = [] }: { defaultOn: boolean; tracks?: Track[] }) {
  const choice = useSyncExternalStore(subscribe, readChoice, () => null);
  const on = choice ? choice === "on" : defaultOn;
  const engine = useRef<Ambience | null>(null);
  const m = useMusic();
  const reduced = usePrefersReducedMotion();
  const spinning = MUSIC && (m.status === "playing" || m.status === "loading");
  // The record is off screen and playing: the pill becomes its little remote.
  const remote = spinning && !m.recordVisible && m.track;

  useEffect(() => {
    const a = new Ambience();
    engine.current = a;
    if (MUSIC) music.connect(a, () => writeChoice("on"));
    const onVis = () => {
      a.setHidden(document.hidden);
      if (MUSIC) music.setHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      if (MUSIC) music.connect(null, null);
      a.dispose();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    if (MUSIC) music.setTracks(tracks);
  }, [tracks]);

  // Sound off = the record stops too (fading).
  useEffect(() => {
    if (MUSIC && !on) music.pause();
  }, [on]);

  // Live equalizer while a record plays (~20 fps; still with reduced motion).
  useEffect(() => {
    if (!spinning || reduced) return;
    const levels = [0, 0, 0, 0];
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 50) return;
      last = now;
      music.levels(levels);
      document.querySelectorAll<HTMLElement>(".sound-bars.is-music").forEach((bars) => {
        bars.querySelectorAll("i").forEach((bar, i) => {
          bar.style.height = `${3 + Math.round(levels[i] * 9)}px`;
        });
      });
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      document.querySelectorAll<HTMLElement>(".sound-bars i").forEach((bar) => (bar.style.height = ""));
    };
  }, [spinning, reduced]);

  useEffect(() => {
    const a = engine.current;
    if (!a) return;
    if (!on) {
      a.stop();
      return;
    }
    if (navigator.userActivation?.hasBeenActive ?? false) {
      a.start();
      return;
    }
    // No click / key press yet: wait for the first one.
    const go = () => a.start();
    const opts = { once: true, capture: true } as const;
    window.addEventListener("pointerdown", go, opts);
    window.addEventListener("keydown", go, opts);
    return () => {
      window.removeEventListener("pointerdown", go, opts);
      window.removeEventListener("keydown", go, opts);
    };
  }, [on]);

  const button = (className: string) => (
    <button
      type="button"
      aria-pressed={remote ? undefined : on}
      aria-label={remote ? copy.contents.music.pauseLabel(m.track!.title) : undefined}
      title={remote ? undefined : copy.sound.label}
      onClick={() => (remote ? music.pause() : writeChoice(on ? "off" : "on"))}
      data-no-egg
      className={className}
    >
      <span aria-hidden className={`sound-bars ${on ? "is-on" : ""} ${spinning ? "is-music" : ""}`}>
        <i />
        <i />
        <i />
        <i />
      </span>
      {remote ? (
        <span className="flex items-center gap-2">
          <span className="serif-accent max-w-[12rem] truncate text-sm normal-case">♪ {m.track!.title}</span>
          <svg aria-hidden viewBox="0 0 10 10" className="size-2.5" fill="currentColor">
            <rect x="1.5" y="1" width="2.2" height="8" rx="0.6" />
            <rect x="6.3" y="1" width="2.2" height="8" rx="0.6" />
          </svg>
        </span>
      ) : (
        <span className="meta-label">{on ? copy.sound.on : copy.sound.off}</span>
      )}
    </button>
  );

  return (
    <GlassPill
      plain={button(
        "glass-thin group fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-pill py-2 pr-3.5 pl-3 text-xs font-semibold text-ink md:bottom-6 md:left-8",
      )}
      wrapClassName="fixed bottom-4 left-4 z-40 md:bottom-6 md:left-8"
      face={button("glisse-pill-face group inline-flex items-center gap-2 py-2 pr-3.5 pl-3 text-xs font-semibold")}
    />
  );
}
