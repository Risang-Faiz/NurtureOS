"use client";
/**
 * DitherPortrait — an image that assembles itself from glowing pixel crosses
 * (ref 12). One of the max-3 "special moments": portrait, project covers,
 * secret page. Used by the About portrait, and by DitherCover for project
 * covers (assemble first, then the real photo fades in).
 *
 * How it works:
 * - The image is drawn small into an offscreen canvas (one pixel per cell,
 *   cover-fit) and read back with getImageData: each cell = one particle with
 *   that colour.
 * - Ordered (4×4 Bayer) dithering on brightness decides each particle's look:
 *   "on" cells become a bright "+" cross, "off" cells a faint dot. That is the
 *   pixel/dither "technology layer" over a human photo.
 * - When the card scrolls into view, particles fly in from below (as if blown
 *   up from the grass), bottom rows first, each easing to its spot. ~2.4 s,
 *   then the loop stops; a still frame costs nothing.
 * - Hover: particles near the pointer are pushed away and spring back, so the
 *   picture can be played with. The loop only runs while something moves.
 * - `liquid` (About portrait, night picture; ref 13): instead of the push, the
 *   cursor stirs the cells like water (src/effects/liquid.ts): ripples
 *   spread, cells drift with the stroke and light up on the crests, then
 *   settle. Press and hold to charge a swell; let go and it bursts into a
 *   wave, bigger the longer you held. On touch screens a tap drops one ripple.
 *   The water is never still while the picture is on screen: a slow sea swell
 *   rolls through the cells and small random bubbles pop up, like water at a
 *   simmer (ref 13's restless field). This keeps the loop running while the
 *   picture is visible; it stops as soon as it scrolls out of view.
 * - The loop also stops while the picture is off screen.
 * - Reduced motion: drawn straight into place, no hover push, no liquid.
 * - Plain 2D canvas: a few thousand rects per frame for a couple of seconds is
 *   cheaper than spinning up another WebGL context.
 *
 * Note: remote images (Supabase Storage, Phase 4) must be served with CORS
 * headers, or getImageData is blocked. The canvas has role="img" + alt text.
 */
import { useEffect, useRef } from "react";
import { onArrival } from "@/lib/arrival";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { chargeLevel, LiquidField } from "./liquid";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

type Particle = {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  delay: number;
  on: boolean;
  /** Grid cell (column, row), for the sea swell. */
  gx: number;
  gy: number;
  color: string;
  r: number;
  g: number;
  b: number;
  dx: number; // hover displacement
  dy: number;
};

const easeOutCubic = (k: number) => 1 - (1 - k) ** 3;
const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export function DitherPortrait({
  src,
  alt,
  className = "",
  cell = 7,
  liquid = false,
  onAssembled,
}: {
  src: string;
  alt: string;
  className?: string;
  /** Size of one pixel cell in CSS px. */
  cell?: number;
  /** Stir the picture like water under the cursor (ref 13) instead of pushing cells away. */
  liquid?: boolean;
  /** Called once the picture has assembled (or right away if it can't: reduced motion, no CORS, load error). */
  onAssembled?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onAssembledRef = useRef(onAssembled);
  useEffect(() => {
    onAssembledRef.current = onAssembled;
  }, [onAssembled]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    let particles: Particle[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let start = -1; // assembly start time; -1 = not started
    let assembled = reduced;
    let pointer: { x: number; y: number } | null = null;
    let field: LiquidField | null = null;
    let press: { x: number; y: number; since: number } | null = null;
    let gridCols = 0;
    let gridRows = 0;
    let bubbleIn = 0.6; // seconds until the next simmer bubble
    let gridOx = 0;
    let gridOy = 0;
    let visible = true;
    let last = -1;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let cellPx = cell;
    let img: HTMLImageElement | null = null;
    let cancelled = false;
    let offArrival = () => {};
    let reported = false;
    const report = () => {
      if (reported || cancelled) return;
      reported = true;
      onAssembledRef.current?.();
    };

    const build = () => {
      if (!img) return;
      const rect = wrap.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      cellPx = w < 320 ? Math.max(5, cell - 1) : cell;

      const cols = Math.floor(w / cellPx);
      const rows = Math.floor(h / cellPx);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      // cover-fit
      const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      octx.drawImage(img, (cols - dw) / 2, (rows - dh) / 2, dw, dh);
      let data: Uint8ClampedArray;
      try {
        data = octx.getImageData(0, 0, cols, rows).data;
      } catch {
        report(); // tainted (no CORS): leave the canvas empty rather than crash
        return;
      }

      const ox = (w - cols * cellPx) / 2 + cellPx / 2;
      const oy = (h - rows * cellPx) / 2 + cellPx / 2;
      gridOx = ox;
      gridOy = oy;
      field = liquid && !reduced ? new LiquidField(cols, rows, { damping: 0.975 }) : null;
      gridCols = cols;
      gridRows = rows;
      particles = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          const threshold = (BAYER[(x % 4) + (y % 4) * 4] + 0.5) / 16;
          const on = smooth(0.12, 0.92, lum) > threshold;
          // Lift colours toward white a little so crosses glow on the dark card.
          const lift = (c: number) => Math.round(c + (255 - c) * 0.22);
          const tx = ox + x * cellPx;
          const ty = oy + y * cellPx;
          particles.push({
            tx,
            ty,
            sx: tx + (Math.random() - 0.3) * 120,
            sy: h + Math.random() * h * 0.35,
            delay: (1 - ty / h) * 0.9 + Math.random() * 0.5,
            on,
            gx: x,
            gy: y,
            color: `rgb(${lift(r)},${lift(g)},${lift(b)})`,
            r: lift(r),
            g: lift(g),
            b: lift(b),
            dx: 0,
            dy: 0,
          });
        }
      }
    };

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!assembled && start < 0) return false; // not on screen yet: nothing to draw
      const t = (now - start) / 1000;
      const dt = last < 0 ? 1 / 60 : Math.min(0.1, (now - last) / 1000);
      last = now;
      if (field && press) field.charge(press.x, press.y, chargeLevel(press.since));
      if (field && assembled) {
        // Simmer: a small bubble pops up somewhere every fraction of a second.
        bubbleIn -= dt;
        if (bubbleIn <= 0) {
          const big = Math.random() < 0.15;
          field.poke(
            Math.random() * gridCols,
            Math.random() * gridRows,
            big ? 1.2 + Math.random() * 0.5 : 0.5 + Math.random() * 0.5,
            big ? 2.6 + Math.random() * 1.2 : 1.2 + Math.random() * 1.2,
          );
          bubbleIn = (coarse ? 0.7 : 0.3) + Math.random() * 0.45;
        }
      }
      field?.update(dt);
      const sea = now / 1000; // the swell runs on its own clock, never stops
      const arm = cellPx * 0.38;
      const thick = Math.max(1, cellPx * 0.18);
      let moving = false;
      let done = true;

      for (let pi = 0; pi < particles.length; pi++) {
        const p = particles[pi];
        let k = 1;
        if (!assembled) {
          k = Math.min(1, Math.max(0, (t - p.delay) / 1.0));
          if (k < 1) done = false;
          if (k <= 0) continue;
        }
        const e = easeOutCubic(k);

        // Hover push, with a spring back (skipped when the liquid field moves the cells).
        if (field) {
          p.dx = 0;
          p.dy = 0;
        } else if (pointer && !reduced) {
          const ddx = p.tx - pointer.x;
          const ddy = p.ty - pointer.y;
          const d = Math.hypot(ddx, ddy);
          const R = 70;
          if (d < R && d > 0.01) {
            const f = (1 - d / R) ** 2 * 22;
            p.dx += ((ddx / d) * f - p.dx) * 0.25;
            p.dy += ((ddy / d) * f - p.dy) * 0.25;
          } else {
            p.dx *= 0.85;
            p.dy *= 0.85;
          }
        } else {
          p.dx *= 0.85;
          p.dy *= 0.85;
        }
        if (Math.abs(p.dx) > 0.05 || Math.abs(p.dy) > 0.05) moving = true;

        let x = p.sx + (p.tx - p.sx) * e + p.dx;
        let y = p.sy + (p.ty - p.sy) * e + p.dy;
        let lit = 0;
        if (field) {
          // Sea swell: two slow crossing waves rolling through the grid.
          const a = Math.sin(p.gx * 0.34 + p.gy * 0.12 - sea * 1.1 + Math.sin(p.gy * 0.21 + sea * 0.6) * 0.9);
          const b = Math.sin(-p.gx * 0.2 + p.gy * 0.31 - sea * 0.8 + Math.sin(p.gx * 0.17 - sea * 0.45) * 0.8);
          x += (field.offsetX(pi) + (a * 0.5 + b * 0.3) * 0.46) * cellPx;
          y += (field.offsetY(pi) + (b * 0.5 - a * 0.2) * 0.46) * cellPx;
          const swellLit = a * b > 0 ? (a * b) ** 2 * 0.42 : 0;
          lit = Math.min(1, field.glow(pi) + swellLit);
        }
        const on = p.on || lit > 0.45;
        ctx.globalAlpha = e * (on ? 1 : 0.32 + lit);
        if (lit > 0.03) {
          // Crests catch the light: mix toward warm sunlight.
          const m = lit * 0.65;
          ctx.fillStyle = `rgb(${Math.round(p.r + (255 - p.r) * m)},${Math.round(p.g + (238 - p.g) * m)},${Math.round(p.b + (196 - p.b) * m)})`;
        } else {
          ctx.fillStyle = p.color;
        }
        if (on) {
          const a = arm * (1 + lit * 0.45);
          ctx.fillRect(x - a, y - thick / 2, a * 2, thick);
          ctx.fillRect(x - thick / 2, y - a, thick, a * 2);
        } else {
          ctx.fillRect(x - thick / 2, y - thick / 2, thick, thick);
        }
      }
      ctx.globalAlpha = 1;
      if (!assembled && done && start >= 0) {
        assembled = true;
        report();
      }
      if (field) return true; // restless water: keeps moving while on screen (the visibility check stops it)
      return !assembled || moving || pointer !== null;
    };

    const loop = (now: number) => {
      raf = visible && draw(now) ? requestAnimationFrame(loop) : 0;
      if (!raf) last = -1;
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && start < 0 && particles.length) {
          start = performance.now();
          kick();
        }
      },
      { threshold: 0.35 },
    );
    // Pause entirely while off screen (resumes when it comes back).
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && (start >= 0 || assembled)) kick();
    });

    const ro = new ResizeObserver(() => {
      build();
      if (start >= 0 || assembled) kick();
    });

    const toGrid = (px: number, py: number) => ({ x: (px - gridOx) / cellPx, y: (py - gridOy) / cellPx });
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const next = { x: e.clientX - r.left, y: e.clientY - r.top };
      const g = toGrid(next.x, next.y);
      if (press) {
        press.x = g.x;
        press.y = g.y;
      }
      if (field && !coarse) {
        if (pointer) {
          const p = toGrid(pointer.x, pointer.y);
          field.drag(g.x, g.y, g.x - p.x, g.y - p.y);
        }
        if (!press) field.setStir(g);
      }
      pointer = next;
      kick();
    };
    const onLeave = () => {
      pointer = null;
      field?.setStir(null);
      kick();
    };
    // Press and hold to charge the swell; let go for a splash (bigger the longer you held).
    const onDown = (e: PointerEvent) => {
      if (!field || (e.pointerType === "mouse" && e.button !== 0)) return;
      const r = canvas.getBoundingClientRect();
      const g = toGrid(e.clientX - r.left, e.clientY - r.top);
      press = { x: g.x, y: g.y, since: performance.now() };
      try {
        canvas.setPointerCapture(e.pointerId); // keep getting the release even if the pointer drifts off
      } catch {
        /* not a real pointer (e.g. synthetic event): fine without capture */
      }
      kick();
    };
    const onUp = () => {
      if (!field || !press) return;
      field.release(press.x, press.y, chargeLevel(press.since));
      press = null;
      kick();
    };

    img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (cancelled) return;
      build();
      if (reduced) {
        draw(performance.now());
        report();
      }
      offArrival = onArrival(() => io.observe(wrap)); // don't assemble behind the arrival clouds
      seen.observe(wrap);
      ro.observe(wrap);
    };
    img.onerror = report;
    img.src = src;

    if (!reduced) {
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);
    }

    return () => {
      cancelled = true;
      offArrival();
      cancelAnimationFrame(raf);
      io.disconnect();
      seen.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [src, cell, liquid]);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <canvas ref={canvasRef} role="img" aria-label={alt} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
