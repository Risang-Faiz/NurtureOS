/**
 * Sky palette — the time-of-day keyframes for the whole world.
 *
 * `t` is the time of day: 0 = morning, 0.25 = noon, 0.5 = afternoon,
 * 0.8 = sunset, 1 = night (secret page only). `sampleSky(t)` blends the two
 * nearest keyframes in linear light (so blends stay clean, never muddy) with
 * a smoothstep ease, and returns everything the shaders and CSS need.
 */

export type SkyKeyframe = {
  t: number;
  label: string;
  zenith: string; // top of the sky
  mid: string; // middle band
  horizon: string; // haze just above the hill
  sun: string; // sun disc + glow colour
  grass: string; // light falling on the grass
  /** Sun position: x 0..1 across the screen, y 0 = horizon, 1 = high noon, < 0 = set. */
  sunX: number;
  sunY: number;
};

export const SKY_KEYFRAMES: SkyKeyframe[] = [
  { t: 0.0, label: "Morning", zenith: "#3566d6", mid: "#8bb0ea", horizon: "#f3dccb", sun: "#fff1c9", grass: "#9fcf5e", sunX: 0.18, sunY: 0.22 },
  { t: 0.25, label: "Noon", zenith: "#0b3fd4", mid: "#3d7cf0", horizon: "#cfe1f8", sun: "#ffffff", grass: "#8cc552", sunX: 0.5, sunY: 0.9 },
  { t: 0.5, label: "Afternoon", zenith: "#1546c4", mid: "#5b90e6", horizon: "#e2d8ec", sun: "#fff0c2", grass: "#86bb4c", sunX: 0.72, sunY: 0.55 },
  { t: 0.65, label: "Golden hour", zenith: "#2b4fb5", mid: "#9aa6dc", horizon: "#ffd6a6", sun: "#ffd27a", grass: "#a3b04a", sunX: 0.82, sunY: 0.25 },
  { t: 0.8, label: "Sunset", zenith: "#33407f", mid: "#c87f9f", horizon: "#ffaa76", sun: "#ff8a4c", grass: "#7d7a3c", sunX: 0.88, sunY: 0.04 },
  { t: 1.0, label: "Night", zenith: "#06141b", mid: "#0b2328", horizon: "#173a3c", sun: "#ff8a4c", grass: "#0f2a22", sunX: 0.95, sunY: -0.3 },
];

/** Where the home page's scroll journey ends (sunset). Night is the secret page. */
export const HOME_END_T = 0.8;

export type Rgb = [number, number, number]; // linear-light, 0..1

export type SkySample = {
  t: number;
  zenith: Rgb;
  mid: Rgb;
  horizon: Rgb;
  sun: Rgb;
  grass: Rgb;
  sunX: number;
  sunY: number;
};

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToLinear(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [toLinear(((n >> 16) & 255) / 255), toLinear(((n >> 8) & 255) / 255), toLinear((n & 255) / 255)];
}

export function linearToHex([r, g, b]: Rgb): string {
  const c = (v: number) =>
    Math.round(Math.min(1, Math.max(0, toSrgb(v))) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

// Pre-convert once.
const FRAMES = SKY_KEYFRAMES.map((k) => ({
  ...k,
  zenithL: hexToLinear(k.zenith),
  midL: hexToLinear(k.mid),
  horizonL: hexToLinear(k.horizon),
  sunL: hexToLinear(k.sun),
  grassL: hexToLinear(k.grass),
}));

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const smooth = (k: number) => k * k * (3 - 2 * k);

export function sampleSky(rawT: number): SkySample {
  const t = Math.min(1, Math.max(0, rawT));
  let i = 0;
  while (i < FRAMES.length - 2 && t > FRAMES[i + 1].t) i++;
  const a = FRAMES[i];
  const b = FRAMES[i + 1];
  const k = smooth((t - a.t) / (b.t - a.t));
  return {
    t,
    zenith: mix(a.zenithL, b.zenithL, k),
    mid: mix(a.midL, b.midL, k),
    horizon: mix(a.horizonL, b.horizonL, k),
    sun: mix(a.sunL, b.sunL, k),
    grass: mix(a.grassL, b.grassL, k),
    sunX: lerp(a.sunX, b.sunX, k),
    sunY: lerp(a.sunY, b.sunY, k),
  };
}

/** Name of the nearest keyframe, for labels and the dev slider. */
export function timeLabel(t: number): string {
  return SKY_KEYFRAMES.reduce((best, k) => (Math.abs(k.t - t) < Math.abs(best.t - t) ? k : best)).label;
}
