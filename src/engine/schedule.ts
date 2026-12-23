/**
 * The home page's day: which chapter happens at which state of the world.
 * Used by the home sections, and by the Contents record later.
 *
 * Story: Opening = high in the sky above a sea of clouds, looking up.
 * Hello = the clouds slice into strips (ref 2) as we drop to the grass.
 * Contents = the strips drift away; the hill opens up. About/Work = standing
 * on the hill. Thanks = sunset, the sun arc comes back to close the day.
 */
import { experiments } from "@/lib/experiments";
import type { WorldState } from "./world-store";

type Chapter = {
  id: string;
  number: string;
  title: string;
  world: Partial<WorldState> & { t: number };
};

export const HOME_CHAPTERS = [
  {
    id: "opening",
    number: "00",
    title: "Opening",
    world: { t: 0.0, horizon: -0.45, eye: 0.6, cloudBase: -0.04, cloudHeight: 0.5, cloudAlpha: 1, slice: 0, arc: 1, labels: 0, ripple: 1, name: 0, dive: 0 },
  },
  {
    id: "hero",
    number: "01",
    title: "Hello",
    // Sundial (prototype): we look down on the meadow from above, so the shadow of the name shows.
    world: experiments.sundialName
      ? { t: 0.03, horizon: 0.62, eye: 7, cloudBase: 0.58, cloudHeight: 0.16, cloudAlpha: 1, slice: 1, arc: 0.3, labels: 0, ripple: 0, name: 1, dive: 1 }
      : { t: 0.08, horizon: 0.17, eye: 0.55, cloudBase: 0.2, cloudHeight: 0.3, cloudAlpha: 1, slice: 1, arc: 0.3, labels: 1, ripple: 0 },
  },
  {
    id: "contents",
    number: "02",
    title: "Contents",
    world: { t: 0.25, horizon: 0.3, eye: 1.0, cloudBase: 0.75, cloudHeight: 0.3, cloudAlpha: 0, slice: 1.6, arc: 0.15, labels: 0, name: 2 },
  },
  { id: "about", number: "03", title: "About", world: { t: 0.42, horizon: 0.5, eye: 1.5, arc: 0.1 } },
  { id: "work", number: "04", title: "Work", world: { t: 0.6, horizon: 0.55, eye: 1.6, arc: 0.1, star: 0 } },
  { id: "ending", number: "05", title: "Thanks", world: { t: 0.8, horizon: 0.32, eye: 1.2, arc: 0.6, star: 1 } },
] as const satisfies readonly Chapter[];

/**
 * Sundial (prototype): the fall from the Opening down to the meadow. `at` = where in
 * the Hello section (svh from its top; the section arrives at 50).
 * Up to -4 we still look up while the clouds close in (effects/CloudRush). Between
 * -4 and 4 all is white, and the camera turns to look down from high above. Then
 * the hill comes up fast, slowing as we arrive.
 */
export const HERO_FALL = [
  { at: -4, world: { horizon: -0.45, eye: 0.6, cloudBase: 0.06, cloudHeight: 0.6, slice: 0, arc: 0, dive: 0.48 } },
  { at: 4, world: { horizon: 1.4, eye: 30, cloudBase: 0.58, cloudHeight: 0.16, slice: 1, arc: 0, dive: 0.56, name: 0 } },
  { at: 26, world: { horizon: 0.98, eye: 14, arc: 0 } },
  { at: 40, world: { horizon: 0.72, eye: 8.6 } },
] as const satisfies readonly { at: number; world: Partial<WorldState> }[];

/** Sundial (prototype): the end of the Hello chapter. The shadow swings while the name holds still (same camera, or the letters would creep up the screen). */
export const HERO_LATE = { t: 0.2, horizon: 0.62, eye: 7, cloudBase: 0.58, cloudHeight: 0.16, cloudAlpha: 0.5, slice: 1.1, name: 1 } as const satisfies Partial<WorldState>;

export type ChapterId = (typeof HOME_CHAPTERS)[number]["id"];

/**
 * A project page is a quiet afternoon on the hill: the title in open sky,
 * the story laid out on the grass, and the light turns golden by the time you
 * reach "next project". Every channel is set at the top so nothing leaks in
 * from the defaults.
 */
export const PROJECT_WORLD = {
  top: { t: 0.45, horizon: 0.14, eye: 1.3, cloudBase: 0.75, cloudHeight: 0.3, cloudAlpha: 0, slice: 1.6, arc: 0, labels: 0, star: 0 },
  story: { t: 0.55, horizon: 0.62, eye: 1.5 },
  next: { t: 0.68, horizon: 0.2, eye: 1.2 },
} as const satisfies Record<string, Partial<WorldState>>;

/**
 * The secret night page: the same hill after dark (t = 1). Clouds gone, the
 * star field out (SkyDome fades it in past t 0.84) and Polaris at full shine.
 */
export const NIGHT_WORLD = {
  t: 1,
  horizon: 0.16,
  eye: 1.15,
  cloudBase: 0.75,
  cloudHeight: 0.3,
  cloudAlpha: 0,
  slice: 1.6,
  arc: 0,
  labels: 0,
  star: 1,
  ripple: 0,
} as const satisfies Partial<WorldState>;

/**
 * Behind /admin and /login: a calm mid-afternoon on the hill, clouds gone, the
 * horizon low so the grass sits along the bottom edge (one still state).
 */
export const BACKSTAGE_WORLD = {
  t: 0.4,
  horizon: 0.2,
  eye: 1.25,
  cloudBase: 0.75,
  cloudHeight: 0.3,
  cloudAlpha: 0,
  slice: 1.6,
  arc: 0,
  labels: 0,
  star: 0,
  ripple: 0,
  name: 2,
  dive: 0,
} satisfies WorldState;
