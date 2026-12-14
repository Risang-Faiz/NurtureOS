"use client";
/**
 * The small sound pill, bottom-left on every public page. Off unless the
 * visitor turns it on, or the owner set "sound on by default" in /admin.
 * The visitor's own choice is remembered in this browser (localStorage).
 * Browsers only play sound after a click or key press, so a default-on
 * setting starts the sound at the visitor's first interaction.
 * The sound itself: src/effects/ambience.ts.
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { GlassPill } from "@/components/GlassPill";
import { copy } from "@/content/copy";
import { Ambience } from "@/effects/ambience";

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

export function SoundToggle({ defaultOn }: { defaultOn: boolean }) {
  const choice = useSyncExternalStore(subscribe, readChoice, () => null);
  const on = choice ? choice === "on" : defaultOn;
  const engine = useRef<Ambience | null>(null);

  useEffect(() => {
    const a = new Ambience();
    engine.current = a;
    const onVis = () => a.setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      a.dispose();
      engine.current = null;
    };
  }, []);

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
      aria-pressed={on}
      title={copy.sound.label}
      onClick={() => writeChoice(on ? "off" : "on")}
      data-no-egg
      className={className}
    >
      <span aria-hidden className={`sound-bars ${on ? "is-on" : ""}`}>
        <i />
        <i />
        <i />
        <i />
      </span>
      <span className="meta-label">{on ? copy.sound.on : copy.sound.off}</span>
    </button>
  );

  return (
    <GlassPill
      plain={button(
        "group fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-pill border border-white/60 bg-white/80 py-2 pr-3.5 pl-3 text-xs font-semibold text-ink shadow-card backdrop-blur-md transition duration-500 ease-soft hover:-translate-y-0.5 hover:bg-white md:bottom-6 md:left-8",
      )}
      wrapClassName="fixed bottom-4 left-4 z-40 md:bottom-6 md:left-8"
      face={button("glisse-pill-face group inline-flex items-center gap-2 py-2 pr-3.5 pl-3 text-xs font-semibold")}
    />
  );
}
