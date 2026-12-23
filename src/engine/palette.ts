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
  /** Clock time on the hill, in hours (6.5 = 06.30). */
  hour: number;
  zenith: string; // top of the sky
  mid: string; // middle band
  horizon: string; // haze just above the hill
  sun: string; // sun disc + glow colour (at night: cool moonlight on the grass tips)
  grass: string; // light falling on the grass
};

/** Sunrise / sunset on the hill, hours. The sun's path is derived from these. */
const SUNRISE = 6;
const SUNSET = 18.6;

/**
 * Sun position from the clock: a smooth arc (ref 1), not keyframes.
 * x 0..1 across the screen; y 0 = horizon, ~1 = high noon, < 0 = below.
 */
export function sunFromHour(hour: number) {
  const day = (hour - SUNRISE) / (SUNSET - SUNRISE);
  return { sunX: 0.12 + 0.76 * day, sunY: Math.sin(Math.PI * day) * 0.95 };
}

export const SKY_KEYFRAMES: SkyKeyframe[] = [
  { t: 0.0, label: "Morning", hour: 6.5, zenith: "#3566d6", mid: "#8bb0ea", horizon: "#f3dccb", sun: "#fff1c9", grass: "#9fcf5e" },
  { t: 0.25, label: "Noon", hour: 12, zenith: "#0b3fd4", mid: "#3d7cf0", horizon: "#cfe1f8", sun: "#ffffff", grass: "#8cc552" },
  { t: 0.5, label: "Afternoon", hour: 15, zenith: "#1546c4", mid: "#5b90e6", horizon: "#e2d8ec", sun: "#fff0c2", grass: "#86bb4c" },
  { t: 0.65, label: "Golden hour", hour: 16.75, zenith: "#2b4fb5", mid: "#9aa6dc", horizon: "#ffd6a6", sun: "#ffd27a", grass: "#a3b04a" },
  { t: 0.8, label: "Sunset", hour: 18.25, zenith: "#33407f", mid: "#c87f9f", horizon: "#ffaa76", sun: "#ff8a4c", grass: "#7d7a3c" },
  { t: 1.0, label: "Night", hour: 21, zenith: "#06141b", mid: "#0b2328", horizon: "#173a3c", sun: "#9fc8c4", grass: "#0f2a22" },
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
  hour: number;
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
  const raw = (t - a.t) / (b.t - a.t);
  const k = smooth(raw);
  const hour = lerp(a.hour, b.hour, raw); // clocks tick evenly, colours ease
  return {
    t,
    hour,
    ...sunFromHour(hour),
    zenith: mix(a.zenithL, b.zenithL, k),
    mid: mix(a.midL, b.midL, k),
    horizon: mix(a.horizonL, b.horizonL, k),
    sun: mix(a.sunL, b.sunL, k),
    grass: mix(a.grassL, b.grassL, k),
  };
}

/** The other way round: at what time `t` is the sun at screen x (0…1)? */
export function timeForSunX(x: number): number {
  const hour = SUNRISE + ((x - 0.12) / 0.76) * (SUNSET - SUNRISE);
  let i = 0;
  while (i < FRAMES.length - 2 && hour > FRAMES[i + 1].hour) i++;
  const a = FRAMES[i];
  const b = FRAMES[i + 1];
  return Math.min(HOME_END_T, Math.max(0, lerp(a.t, b.t, (hour - a.hour) / (b.hour - a.hour))));
}

/** "06.30"-style clock for a time in hours. */
export function formatClock(hours: number): string {
  const total = Math.round(hours * 60);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

/** Name of the nearest keyframe, for labels and the dev slider. */
export function timeLabel(t: number): string {
  return SKY_KEYFRAMES.reduce((best, k) => (Math.abs(k.t - t) < Math.abs(best.t - t) ? k : best)).label;
}
