"use client";
/**
 * SignalGlitch — experiment signalGlitch (docs/experiments.md): a short
 * "signal shake", the technology layer of the brief (glitches, scan lines)
 * as a rare accent.
 *
 * How it works:
 * - pulseSignal() puts <html data-signal> on for ~220 ms. While it is on, CSS
 *   (globals.css, "Experiment signalGlitch") splits the visible headings into
 *   a red and a blue copy a few px apart (two drop-shadows) with a small
 *   stepped jitter, and this component's overlay shows thin scan lines that
 *   flicker. Nothing is filtered outside that moment.
 * - Two triggers: a very fast scroll (over ~6000 px/s, at most once every
 *   4 s), and the cloud-slice strips closing over the screen
 *   (CloudSliceTransition calls pulseSignal()).
 * - Reduced motion or a touch screen: never fires.
 */
import { useEffect } from "react";
import { experiments } from "@/lib/experiments";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

const DURATION_MS = 220;
const FAST_PX_PER_S = 6000;
const COOLDOWN_MS = 4000;

let timer = 0;
let last = 0;

const allowed = () =>
  experiments.signalGlitch &&
  typeof window !== "undefined" &&
  !prefersReducedMotion() &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/** One short signal shake. Safe to call from anywhere; does nothing when the experiment is off. */
export function pulseSignal() {
  if (!allowed()) return;
  last = performance.now();
  const html = document.documentElement;
  // Restart cleanly if one is already running.
  delete html.dataset.signal;
  void html.offsetWidth;
  html.dataset.signal = "";
  window.clearTimeout(timer);
  timer = window.setTimeout(() => delete html.dataset.signal, DURATION_MS);
}

export function SignalGlitch() {
  useEffect(() => {
    if (!allowed()) return;
    let y0 = window.scrollY;
    let t0 = performance.now();
    const onScroll = () => {
      const now = performance.now();
      const dt = now - t0;
      if (dt < 60) return;
      const speed = (Math.abs(window.scrollY - y0) / dt) * 1000;
      y0 = window.scrollY;
      t0 = now;
      if (speed > FAST_PX_PER_S && now - last > COOLDOWN_MS) pulseSignal();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
      delete document.documentElement.dataset.signal;
    };
  }, []);

  if (!experiments.signalGlitch) return null;
  return <div aria-hidden className="signal-scan pointer-events-none fixed inset-0 z-[72]" />;
}
