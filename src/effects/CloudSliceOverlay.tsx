"use client";
/**
 * CloudSliceOverlay — the vertical labels and ✦ sparkles that ride on the
 * cloud strips (ref 2).
 *
 * How it works: the clouds are WebGL, the labels are DOM text. Both use
 * stripCount() and stripOffsets() from engine/projection.ts, so each label is
 * centred on its strip and sits on top of that strip's clouds, moving with it
 * as the strips slide. Positions are written straight to `transform` from the
 * world store. Opacity = world.labels × world.cloudAlpha.
 *
 * Decorative only (aria-hidden): the same words appear as real text in About.
 */
import { useEffect, useRef } from "react";
import { MAX_STRIPS, stripCount, stripOffsets } from "@/engine/projection";
import { onWorld } from "@/engine/world-store";
import { Sparkle } from "./Sparkle";

const SPARKLE_STRIPS = [0, 4, 7, 9];

export function CloudSliceOverlay({ labels }: { labels: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const sparkles = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const offsets = new Float32Array(MAX_STRIPS);
    let w = window.innerWidth;
    let h = window.innerHeight;
    let last: Parameters<Parameters<typeof onWorld>[0]>[0] | null = null;

    const place = (world: NonNullable<typeof last>) => {
      last = world;
      const alpha = world.labels * world.cloudAlpha;
      if (root.current) root.current.style.opacity = String(alpha);
      if (alpha < 0.01) return;

      const n = stripCount(w / h);
      stripOffsets(world.slice, offsets);
      const stripW = w / n;
      const topOf = (i: number) => (1 - (world.cloudBase + offsets[i] + world.cloudHeight * 0.78)) * h;

      items.current.forEach((el, k) => {
        if (!el) return;
        const i = 1 + k * 2; // every other strip, starting at the second
        if (i >= n) {
          el.style.visibility = "hidden";
          return;
        }
        el.style.visibility = "visible";
        el.style.transform = `translate(${(i + 0.5) * stripW}px, ${topOf(i) - 28}px) translate(-50%, -100%)`;
      });

      sparkles.current.forEach((el, k) => {
        if (!el) return;
        const i = Math.min(SPARKLE_STRIPS[k], n - 1);
        const x = i === n - 1 ? w - 2 : (i + 1) * stripW; // on the seam, like the poster
        el.style.transform = `translate(${x}px, ${topOf(i) - 120 - k * 37}px) translate(-50%, -50%)`;
      });
    };

    const onResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      if (last) place(last);
    };
    window.addEventListener("resize", onResize);
    const unsubscribe = onWorld(place);
    return () => {
      window.removeEventListener("resize", onResize);
      unsubscribe();
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="pointer-events-none fixed inset-0 -z-[5] text-white" style={{ opacity: 0 }}>
      {labels.slice(0, 5).map((label, k) => (
        <span
          key={label}
          ref={(el) => {
            items.current[k] = el;
          }}
          className="absolute top-0 left-0"
        >
          {/* Rotated inside, so the outer transform stays in screen space. Reads bottom-to-top. */}
          <span
            className="serif-accent block text-lg whitespace-nowrap drop-shadow-[0_1px_8px_rgb(15_26_43/0.25)] md:text-2xl"
            style={{ writingMode: "vertical-rl", rotate: "180deg" }}
          >
            {label}
          </span>
        </span>
      ))}
      {SPARKLE_STRIPS.map((_, k) => (
        <span
          key={k}
          ref={(el) => {
            sparkles.current[k] = el;
          }}
          className="absolute top-0 left-0"
        >
          <Sparkle size={k % 2 ? 12 : 16} delay={k * 0.7} />
        </span>
      ))}
    </div>
  );
}
