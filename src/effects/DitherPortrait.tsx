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
 * - Reduced motion: drawn straight into place, no hover push.
 * - Plain 2D canvas: a few thousand rects per frame for a couple of seconds is
 *   cheaper than spinning up another WebGL context.
 *
 * Note: remote images (Supabase Storage, Phase 4) must be served with CORS
 * headers, or getImageData is blocked. The canvas has role="img" + alt text.
 */
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

type Particle = {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  delay: number;
  on: boolean;
  color: string;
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
  onAssembled,
}: {
  src: string;
  alt: string;
  className?: string;
  /** Size of one pixel cell in CSS px. */
  cell?: number;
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
    let cellPx = cell;
    let img: HTMLImageElement | null = null;
    let cancelled = false;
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
            color: `rgb(${lift(r)},${lift(g)},${lift(b)})`,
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
      const arm = cellPx * 0.38;
      const thick = Math.max(1, cellPx * 0.18);
      let moving = false;
      let done = true;

      for (const p of particles) {
        let k = 1;
        if (!assembled) {
          k = Math.min(1, Math.max(0, (t - p.delay) / 1.0));
          if (k < 1) done = false;
          if (k <= 0) continue;
        }
        const e = easeOutCubic(k);

        // Hover push, with a spring back.
        if (pointer && !reduced) {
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

        const x = p.sx + (p.tx - p.sx) * e + p.dx;
        const y = p.sy + (p.ty - p.sy) * e + p.dy;
        ctx.globalAlpha = e * (p.on ? 1 : 0.32);
        ctx.fillStyle = p.color;
        if (p.on) {
          ctx.fillRect(x - arm, y - thick / 2, arm * 2, thick);
          ctx.fillRect(x - thick / 2, y - arm, thick, arm * 2);
        } else {
          ctx.fillRect(x - thick / 2, y - thick / 2, thick, thick);
        }
      }
      ctx.globalAlpha = 1;
      if (!assembled && done && start >= 0) {
        assembled = true;
        report();
      }
      return !assembled || moving || pointer !== null;
    };

    const loop = (now: number) => {
      raf = draw(now) ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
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

    const ro = new ResizeObserver(() => {
      build();
      if (start >= 0 || assembled) kick();
    });

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      kick();
    };
    const onLeave = () => {
      pointer = null;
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
      io.observe(wrap);
      ro.observe(wrap);
    };
    img.onerror = report;
    img.src = src;

    if (!reduced) {
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [src, cell]);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <canvas ref={canvasRef} role="img" aria-label={alt} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
