"use client";
/**
 * SkyEngine — turns scroll position into time of day, and time of day into
 * CSS variables.
 *
 * How it works:
 * 1. Every <SkySection t> is measured once (and again on resize): we store the
 *    page-Y of its vertical middle.
 * 2. Each GSAP tick, the middle of the viewport is compared with those points;
 *    the time is blended linearly between the two nearest sections and clamped
 *    at both ends. Nothing is recomputed while the page is still.
 * 3. Whenever the time changes, `sampleSky(t)` gives the colours / sun position
 *    and we write them to :root as --sky-*, --sun-*, --light-*, --grass-tint.
 *    CSS (card shadows, the fallback sky) and the WebGL sky both follow.
 *
 * Renders nothing.
 */
import { useEffect } from "react";
import { gsap } from "@/lib/motion/gsap";
import { linearToHex, sampleSky } from "./palette";
import { sectionRegistry } from "./sections";
import { timeStore } from "./time-store";

type Point = { y: number; t: number };

export function writeSkyVars(t: number, root: HTMLElement = document.documentElement) {
  const s = sampleSky(t);
  const st = root.style;
  st.setProperty("--sky-t", s.t.toFixed(4));
  st.setProperty("--sky-zenith", linearToHex(s.zenith));
  st.setProperty("--sky-mid", linearToHex(s.mid));
  st.setProperty("--sky-horizon", linearToHex(s.horizon));
  st.setProperty("--sun-color", linearToHex(s.sun));
  st.setProperty("--grass-tint", linearToHex(s.grass));
  st.setProperty("--sun-x", s.sunX.toFixed(4));
  st.setProperty("--sun-y", s.sunY.toFixed(4));
  // Shadows fall away from the sun and stretch as it gets lower.
  const height = Math.max(0, Math.min(1, s.sunY));
  st.setProperty("--light-x", `${((0.5 - s.sunX) * 44).toFixed(1)}px`);
  st.setProperty("--light-y", `${(12 + (1 - height) * 16).toFixed(1)}px`);
}

export function SkyEngine() {
  useEffect(() => {
    let points: Point[] = [];
    let still: number | null = null;
    let lastVersion = -1;
    let dirty = true;
    let lastY = -1;

    const measure = () => {
      still = null;
      const pts: Point[] = [];
      for (const { el, t } of sectionRegistry.list()) {
        if (el.dataset.skyStill !== undefined) {
          still = t;
          continue;
        }
        const r = el.getBoundingClientRect();
        if (r.height === 0) continue; // hidden (e.g. inactive route)
        pts.push({ y: r.top + window.scrollY + r.height / 2, t });
      }
      points = pts.sort((a, b) => a.y - b.y);
    };

    const timeAt = (y: number): number => {
      if (still !== null) return still;
      if (points.length === 0) return 0;
      if (y <= points[0].y) return points[0].t;
      const last = points[points.length - 1];
      if (y >= last.y) return last.t;
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        if (y <= b.y) return a.t + ((y - a.y) / (b.y - a.y)) * (b.t - a.t);
      }
      return last.t;
    };

    const tick = () => {
      const v = sectionRegistry.version();
      if (v !== lastVersion) {
        lastVersion = v;
        dirty = true;
      }
      if (dirty) {
        measure();
        dirty = false;
        lastY = -1;
      }
      const y = window.scrollY + window.innerHeight / 2;
      if (y === lastY) return;
      lastY = y;
      timeStore.setScrollTime(timeAt(y));
    };

    const ro = new ResizeObserver(() => {
      dirty = true;
    });
    ro.observe(document.body);
    const onResize = () => (dirty = true);
    window.addEventListener("resize", onResize);

    // Write CSS variables whenever time changes, at most once per frame.
    let raf = 0;
    const write = () => {
      raf = 0;
      writeSkyVars(timeStore.getTime());
    };
    const unsubscribe = timeStore.subscribe(() => {
      if (!raf) raf = requestAnimationFrame(write);
    });

    tick();
    writeSkyVars(timeStore.getTime());
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      unsubscribe();
      cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
