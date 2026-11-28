"use client";
/**
 * VisitorStars — the stars visitors left at the Ending (LeaveStar), shining in
 * the secret night page's sky next to Polaris.
 *
 * How it works:
 * - One small fixed 2D canvas behind the page content (above the WebGL sky).
 *   Each star is a tiny warm-white pixel cross (the site's "technology layer"
 *   mark; warmer than the sky's own stars, so visitors can tell theirs), its
 *   size and twinkle speed picked from its position so they never change
 *   between visits.
 * - Stars are stored as x 0…1 across, y 0…1 down the sky (1 = horizon); the
 *   horizon comes from the sky engine every frame, so they always sit in the
 *   sky above the hill whatever the screen size.
 * - Twinkle: each star's brightness breathes on its own slow sine. Redrawn at
 *   most 30 times a second, only while the tab is visible; up to 2000 stars
 *   cost well under 1 ms.
 * - Fades in with the night (world time past ~0.86), so it never shows on a
 *   daytime page.
 * - Reduced motion: drawn once, no twinkle.
 */
import { useEffect, useRef } from "react";
import type { SkyStar } from "@/content/types";
import { worldStore } from "@/engine/world-store";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function VisitorStars({ stars }: { stars: SkyStar[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || stars.length === 0) return;
    const reduced = prefersReducedMotion();
    const list = stars.map((s) => {
      const r = hash(s.x, s.y);
      return { x: s.x, y: s.y, size: r < 0.15 ? 2 : 1, speed: 0.6 + r * 1.6, phase: r * 6.283 };
    });

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();

    const draw = (time: number) => {
      const world = worldStore.getWorld();
      const night = Math.min(1, Math.max(0, (world.t - 0.86) / 0.08));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (night <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sky = (1 - world.horizon) * h;
      ctx.fillStyle = "#fff3cf";
      for (const s of list) {
        const tw = reduced ? 0.8 : 0.45 + 0.55 * Math.sin(time * s.speed + s.phase) ** 2;
        ctx.globalAlpha = tw * night;
        const px = Math.round(s.x * w);
        const py = Math.round(s.y * sky);
        const a = s.size;
        // A pixel cross: centre + four arms.
        ctx.fillRect(px - a, py - a, a * 2, a * 2);
        ctx.globalAlpha = tw * night * 0.45;
        ctx.fillRect(px - a * 3, py - a * 0.5, a * 6, a);
        ctx.fillRect(px - a * 0.5, py - a * 3, a, a * 6);
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // ~30 fps is plenty for a twinkle
      last = now;
      draw(now / 1000);
    };
    const onResize = () => {
      resize();
      draw(performance.now() / 1000);
    };
    window.addEventListener("resize", onResize);
    if (reduced) {
      // Wait for the sky engine to reach the night, then draw once (and on resize).
      const off = worldStore.subscribe(() => draw(0));
      draw(0);
      return () => {
        off();
        window.removeEventListener("resize", onResize);
      };
    }
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [stars]);

  if (stars.length === 0) return null;
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-[5] h-full w-full" />;
}
