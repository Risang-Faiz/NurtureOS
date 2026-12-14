"use client";
/**
 * NightCrt — experiment nightCrt (docs/experiments.md): arriving at the night
 * page, the screen switches on like an old tube TV, once per visit.
 *
 * How it works (CSS only, globals.css "Experiment nightCrt", ~650 ms):
 * a dark screen; a bright dot opens into a thin horizontal line across the
 * middle; the dark halves above and below slide apart from that line while
 * scan lines flicker over the picture; then everything fades. It sits above
 * the cloud-slice strips, so it is what you see as the page arrives.
 * "Once per visit" = once per browser tab session (sessionStorage). On a
 * full page load a tiny script in the root layout (night-crt-seen.ts) marks
 * <html data-crt-seen> before the first paint when it already played, so a
 * reload never flashes it.
 * Reduced motion: never shown.
 */
import { useEffect, useState } from "react";
import { experiments } from "@/lib/experiments";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { NIGHT_CRT_KEY as KEY } from "./night-crt-seen";

export function NightCrt() {
  const [on, setOn] = useState(experiments.nightCrt);

  useEffect(() => {
    if (!experiments.nightCrt) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {
      // Storage blocked: just play it.
    }
    // Also runs again when a kept-alive night page is shown again (Activity), so set both ways.
    const play = !seen && !prefersReducedMotion();
    queueMicrotask(() => setOn(play));
  }, []);

  /** Played to the end: remember it for this visit (marked here, not on mount, so a double-run effect can't skip it). */
  const done = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setOn(false);
  };

  if (!on) return null;
  return (
    <div aria-hidden className="night-crt pointer-events-none fixed inset-0 z-[73]" onAnimationEnd={(e) => e.target === e.currentTarget && done()}>
      <div className="night-crt-half night-crt-top" />
      <div className="night-crt-half night-crt-bottom" />
      <div className="night-crt-line" />
      <div className="night-crt-scan" />
    </div>
  );
}
