/**
 * Projection — the shared maths that keep WebGL and the DOM overlays lined up.
 * Anything that must sit "on" something drawn in WebGL (the sun-arc marker,
 * labels riding the cloud strips) uses these same functions as the shaders.
 * All screen positions are 0..1 with y measured UP from the bottom edge.
 */
import type { WorldState } from "./world-store";

/** Vertical field of view of the world camera, degrees. */
export const FOV = 40;

/** Camera pitch (radians, positive = looking up) that puts the horizon at screen-y `h`. */
export function pitchForHorizon(h: number): number {
  return Math.atan((0.5 - h) * 2 * Math.tan(((FOV / 2) * Math.PI) / 180));
}

/** Lowest screen-y the sun is drawn at: just above the horizon, or above the cloud tops. */
export function sunBase(w: Pick<WorldState, "horizon" | "cloudBase" | "cloudHeight" | "cloudAlpha">): number {
  const aboveHorizon = w.horizon + 0.06;
  const aboveClouds = Math.max(aboveHorizon, w.cloudBase + w.cloudHeight * 0.8);
  return aboveHorizon + (aboveClouds - aboveHorizon) * Math.min(1, Math.max(0, w.cloudAlpha));
}

/** Where the sun is on screen, for a sun height `sunY` (0 horizon … 1 noon). */
export function sunScreen(sunX: number, sunY: number, base: number) {
  return { x: sunX, y: base + (0.88 - base) * sunY };
}

/* ── Cloud strips (ref 2) ─────────────────────────────────────────────── */

export const MAX_STRIPS = 10;

/** Fewer, wider strips on narrow screens. */
export function stripCount(aspect: number): number {
  return aspect >= 1 ? 10 : 6;
}

// Hand-tuned so neighbouring strips go opposite ways, like the reference.
const JAG = [0.35, -0.2, 0.6, -0.45, 0.1, 0.75, -0.3, 0.5, -0.6, 0.25];
const RISE = [0.25, 0.55, 0.1, 0.7, 0.35, 0.05, 0.6, 0.3, 0.8, 0.15];

/**
 * Vertical offset of each strip (screen units, + = up).
 * slice 0 → whole bank; 1 → jagged strips; >1 → strips float up at their own speed.
 */
export function stripOffsets(slice: number, out: Float32Array = new Float32Array(MAX_STRIPS)): Float32Array {
  const a = Math.min(1, Math.max(0, slice));
  const drift = Math.max(0, slice - 1);
  for (let i = 0; i < MAX_STRIPS; i++) out[i] = a * JAG[i] * 0.07 + drift * RISE[i] * 0.9;
  return out;
}

/* ── The hill ─────────────────────────────────────────────────────────── */

/** Ground height at world (x, z). Mirrors `hill()` in effects/glsl/common.ts. */
export function hillHeight(x: number, z: number): number {
  return (
    1.1 * Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.035 + 0.4) +
    0.55 * Math.sin(x * 0.11 - z * 0.07 + 2.0) +
    0.25 * Math.sin(x * 0.23 + z * 0.19)
  );
}

/** Where the camera stands. */
export const CAMERA_Z = 8;

/** Where the Polaris star sits on screen (x, y up). Shared by the shader and any DOM hit area. */
export const STAR_POS = { x: 0.8, y: 0.9 };
