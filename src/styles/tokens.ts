/**
 * Token index for the /tokens preview page. Only NAMES live here; the values
 * live once, in src/app/globals.css (@theme) and src/engine/palette.ts.
 */
export const COLOR_GROUPS: { title: string; names: string[] }[] = [
  { title: "Sky", names: ["sky-900", "sky-700", "sky-500", "sky-300", "sky-100", "haze-lilac"] },
  { title: "Grass", names: ["grass-900", "grass-700", "grass-500", "grass-300", "grass-100"] },
  { title: "Light", names: ["cloud", "sun-200", "sun-400", "sun-600"] },
  { title: "Sunset", names: ["peach", "blush", "dusk"] },
  { title: "Night", names: ["night-900", "night-700", "night-500"] },
  { title: "Ink", names: ["ink", "ink-soft"] },
];

export const LIVE_VARS = [
  "--sky-t",
  "--sky-zenith",
  "--sky-mid",
  "--sky-horizon",
  "--sun-color",
  "--sun-x",
  "--sun-y",
  "--grass-tint",
  "--light-x",
  "--light-y",
  "--on-sky",
] as const;
