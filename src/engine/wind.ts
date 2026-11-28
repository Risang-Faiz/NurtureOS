"use client";
/**
 * Wind from the cursor — a fast mouse stroke over the hill becomes a gust.
 *
 * How it works:
 * - start() listens to mouse / pen movement on the window (the canvas itself
 *   ignores the pointer). Strokes faster than ~450 px/s raise the gust's
 *   strength (0…1, faster = stronger) and set its centre to the cursor and its
 *   direction to the stroke's, in screen space (NDC, like gl_Position).
 * - step(dt) runs every frame (Meadow): the gust rolls on a little in its
 *   direction after the cursor stops, then fades over about a second.
 * - Meadow bends blades near the gust's centre the way it blows; Motes lifts a
 *   few pixel specks off the grass while it is strong.
 * - Calm where it should be: nothing on touch screens or with reduced motion,
 *   and nothing while the Opening's water is up (`ripple` channel), so the
 *   Opening stays still unless pressed.
 */
import { worldStore } from "./world-store";

export type Gust = {
  /** Centre, screen NDC (-1…1). */
  x: number;
  y: number;
  /** Direction of travel, screen NDC per second (smoothed). */
  vx: number;
  vy: number;
  /** Strength 0…1. */
  amt: number;
};

const gust: Gust = { x: 0, y: -2, vx: 0, vy: 0, amt: 0 };
let users = 0;
let detach: (() => void) | null = null;

function attach() {
  if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }
  let lastX = -1;
  let lastY = -1;
  let lastT = 0;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const now = performance.now();
    if (lastX >= 0 && now > lastT) {
      const dt = Math.min(0.1, (now - lastT) / 1000);
      const vx = (e.clientX - lastX) / dt;
      const vy = (e.clientY - lastY) / dt;
      const speed = Math.hypot(vx, vy);
      // Smoothed direction, in NDC per second.
      gust.vx += ((vx / window.innerWidth) * 2 - gust.vx) * 0.25;
      gust.vy += ((-vy / window.innerHeight) * 2 - gust.vy) * 0.25;
      if (speed > 450 && worldStore.getWorld().ripple < 0.05) {
        gust.amt = Math.max(gust.amt, Math.min(1, (speed - 450) / 1800));
        gust.x = (e.clientX / window.innerWidth) * 2 - 1;
        gust.y = 1 - (e.clientY / window.innerHeight) * 2;
      }
    }
    lastX = e.clientX;
    lastY = e.clientY;
    lastT = now;
  };
  const onLeave = () => {
    lastX = -1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  return () => {
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
  };
}

export const wind = {
  /** Start listening (ref-counted); returns the stop function. */
  start() {
    if (users++ === 0) detach = attach();
    return () => {
      if (--users === 0) {
        detach?.();
        detach = null;
        gust.amt = 0;
      }
    };
  },
  /** Advance the gust by dt seconds: it rolls on, slows and fades. */
  step(dt: number) {
    if (gust.amt <= 0.001) {
      gust.amt = 0;
      return;
    }
    gust.x += gust.vx * dt * 0.3;
    gust.y += gust.vy * dt * 0.3;
    const slow = Math.exp(-dt * 2.5);
    gust.vx *= slow;
    gust.vy *= slow;
    gust.amt *= Math.exp(-dt / 0.75);
  },
  get: (): Readonly<Gust> => gust,
};
