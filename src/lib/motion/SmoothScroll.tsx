"use client";
/**
 * SmoothScroll — Lenis smooth scrolling, driven by GSAP's ticker so Lenis,
 * ScrollTrigger and every GSAP tween share one clock (no double rAF loops).
 *
 * - Touch devices keep native scrolling (Lenis `syncTouch` stays off).
 * - Reduced motion: Lenis is not created at all; the page scrolls natively and
 *   `scrollTo` jumps instantly.
 * - `useSmoothScroll().scrollTo(target)` works either way (used by Contents later).
 */
import Lenis from "lenis";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "./gsap";
import { usePrefersReducedMotion } from "./reduced-motion";

type ScrollTarget = string | number | HTMLElement;
/** `immediate` jumps without the glide (used by page transitions while the screen is covered). */
type ScrollApi = { scrollTo: (target: ScrollTarget, opts?: { offset?: number; immediate?: boolean }) => void };

const ScrollContext = createContext<ScrollApi>({ scrollTo: () => {} });

export function useSmoothScroll() {
  return useContext(ScrollContext);
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reduced) return;

    const lenis = new Lenis({ autoRaf: false, smoothWheel: true, lerp: 0.1 });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  const scrollTo = useCallback<ScrollApi["scrollTo"]>((target, opts) => {
    const offset = opts?.offset ?? 0;
    const lenis = lenisRef.current;
    if (lenis) {
      // After a route change the page height is new; Lenis would clamp to the old one.
      if (opts?.immediate) lenis.resize();
      lenis.scrollTo(target, opts?.immediate ? { offset, immediate: true, force: true } : { offset, duration: 1.6 });
      return;
    }
    // Native fallback (reduced motion): instant jump.
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    const y = typeof el === "number" ? el : el ? el.getBoundingClientRect().top + window.scrollY : 0;
    window.scrollTo({ top: y + offset, behavior: "instant" });
  }, []);

  const api = useMemo(() => ({ scrollTo }), [scrollTo]);
  return <ScrollContext.Provider value={api}>{children}</ScrollContext.Provider>;
}
