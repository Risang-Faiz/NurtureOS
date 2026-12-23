"use client";
/**
 * SkyEngine — turns scroll position into the state of the world, and the time
 * of day into CSS variables.
 *
 * How it works:
 * 1. Every <SkySection world> is measured once (and again on resize): we store
 *    the page-Y of its vertical middle and the channels it sets.
 * 2. Each GSAP tick, the middle of the viewport is compared with those points.
 *    For each channel, the value is blended linearly between the two nearest
 *    sections that define it, clamped at both ends. Nothing is recomputed while
 *    the page is still.
 * 3. When the time of day changes, `sampleSky(t)` gives colours and sun
 *    position, written to :root as --sky-*, --sun-*, --light-*, --grass-tint.
 *    CSS (card shadows, the fallback sky) and WebGL both follow.
 *
 * Renders nothing.
 */
import { useEffect } from "react";
import { gsap } from "@/lib/motion/gsap";
import { linearToHex, sampleSky } from "./palette";
import { sectionRegistry } from "./sections";
import { timeScroll } from "./time-scroll";
import { WORLD_CHANNELS, WORLD_DEFAULTS, worldStore, type WorldChannel, type WorldState } from "./world-store";

type Point = { y: number; v: number };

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

function blend(points: Point[], y: number, fallback: number): number {
  if (points.length === 0) return fallback;
  if (y <= points[0].y) return points[0].v;
  const last = points[points.length - 1];
  if (y >= last.y) return last.v;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    // Same y (e.g. measured before layout settled) would be 0/0 = NaN.
    if (y <= b.y) return b.y - a.y < 1e-6 ? b.v : a.v + ((y - a.y) / (b.y - a.y)) * (b.v - a.v);
  }
  return last.v;
}

export function SkyEngine() {
  useEffect(() => {
    const channels = {} as Record<WorldChannel, Point[]>;
    let still: Partial<WorldState> | null = null;
    let lastVersion = -1;
    let dirty = true;
    let lastY = Number.NaN;
    const next: WorldState = { ...WORLD_DEFAULTS };

    const measure = () => {
      still = null;
      for (const k of WORLD_CHANNELS) channels[k] = [];
      for (const { el, values, still: isStill } of sectionRegistry.list()) {
        if (isStill) {
          still = values;
          continue;
        }
        const r = el.getBoundingClientRect();
        if (r.height === 0) continue; // hidden (e.g. inactive route)
        const y = r.top + window.scrollY + r.height / 2;
        for (const k of WORLD_CHANNELS) {
          const v = values[k];
          if (v !== undefined) channels[k].push({ y, v });
        }
      }
      for (const k of WORLD_CHANNELS) channels[k].sort((a, b) => a.y - b.y);
      timeScroll.setPoints(still ? [] : channels.t);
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
        lastY = Number.NaN;
      }
      const y = window.scrollY + window.innerHeight / 2;
      if (y === lastY) return;
      lastY = y;
      for (const k of WORLD_CHANNELS) {
        const s = still as Partial<WorldState> | null;
        next[k] = s && s[k] !== undefined ? s[k]! : blend(channels[k], y, WORLD_DEFAULTS[k]);
      }
      worldStore.setScrollWorld(next);
    };

    const ro = new ResizeObserver(() => {
      dirty = true;
    });
    ro.observe(document.body);
    const onResize = () => (dirty = true);
    window.addEventListener("resize", onResize);

    // Write CSS variables when the time changes, at most once per frame.
    let raf = 0;
    let writtenT = Number.NaN;
    const write = () => {
      raf = 0;
      const t = worldStore.getTime();
      if (t === writtenT) return;
      writtenT = t;
      writeSkyVars(t);
    };
    const unsubscribe = worldStore.subscribe(() => {
      if (!raf) raf = requestAnimationFrame(write);
    });

    tick();
    write();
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
