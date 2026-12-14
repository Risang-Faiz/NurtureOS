/**
 * Motion tokens: the one set of durations and easings the whole site moves with.
 * The CSS side lives in globals.css (--dur-* and --ease-*); keep both in step.
 *
 * - press  120ms: a button going down under a finger or click
 * - quick  220ms: colour / opacity changes, small state flips
 * - base   450ms: hover lifts, arrows, pills, anything that moves a little
 * - slow   800ms: things entering, images fading in, the tonearm
 * - scene 1200ms: big moves (cards rising, the sky leaning, scroll-to)
 *
 * Easings are registered with GSAP as "soft" (calm ease-out, for arriving)
 * and "drift" (gentle in-out, for travelling) in ./gsap.ts.
 */
export const DUR = {
  press: 0.12,
  quick: 0.22,
  base: 0.45,
  slow: 0.8,
  scene: 1.2,
} as const;

export const EASE = {
  soft: "soft",
  drift: "drift",
} as const;

/** Same curves as --ease-soft / --ease-drift in globals.css. */
export const EASE_CURVES = {
  soft: "0.22,1,0.36,1",
  drift: "0.45,0,0.2,1",
} as const;
