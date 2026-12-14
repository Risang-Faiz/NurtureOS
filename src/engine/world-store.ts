"use client";
/**
 * World store — the live state of the hill, as plain numbers ("channels").
 *
 *   t            time of day (0 morning … 0.8 sunset … 1 night)
 *   horizon      where the horizon sits on screen (0 = bottom edge, 1 = top;
 *                negative = below the screen, i.e. we are looking up at the sky)
 *   eye          camera height above the grass, in metres
 *   cloudBase    screen-y of the bottom of the cloud bank
 *   cloudHeight  how tall the cloud bank is (screen units)
 *   cloudAlpha   cloud opacity
 *   slice        cloud-slice amount: 0 whole, 1 sliced strips (ref 2), >1 strips drift away
 *   arc          opacity of the sun-arc overlay
 *   labels       opacity of the vertical labels in the cloud strips
 *   star         brightness of the Polaris star (Ending, secret page)
 *   ripple       cursor ripples through the sky (Opening only; 0 = none)
 *
 * SkyEngine fills it from the page position; the dev slider can override `t`.
 * `setScrub(dt)` adds a temporary offset to `t` (the Contents record, dragged
 * round, turns the day); it is clamped to daylight (0…SCRUB_MAX_T) so the
 * secret night never shows, and goes back to 0 when the record is let go.
 * `setPeek(t, amount)` (experiment contentsPeek) leans the time toward one
 * chapter's hour, 0 = not at all, 1 = fully; the same daylight clamp applies.
 * WebGL reads `getWorld()` every frame without React; UI uses the hooks.
 */
import { useSyncExternalStore } from "react";

export type WorldState = {
  t: number;
  horizon: number;
  eye: number;
  cloudBase: number;
  cloudHeight: number;
  cloudAlpha: number;
  slice: number;
  arc: number;
  labels: number;
  /** Brightness of the Polaris star (0 hidden … 1 shining). */
  star: number;
  /** Cursor ripples through the sky (0 none … 1 Opening). */
  ripple: number;
};

export type WorldChannel = keyof WorldState;

export const WORLD_CHANNELS: WorldChannel[] = [
  "t",
  "horizon",
  "eye",
  "cloudBase",
  "cloudHeight",
  "cloudAlpha",
  "slice",
  "arc",
  "labels",
  "star",
  "ripple",
];

/** Used for pages that never mention a channel. */
export const WORLD_DEFAULTS: WorldState = {
  t: 0.25,
  horizon: 0.3,
  eye: 1.4,
  cloudBase: 0.6,
  cloudHeight: 0.3,
  cloudAlpha: 0,
  slice: 0,
  arc: 0,
  labels: 0,
  star: 0,
  ripple: 0,
};

type Listener = () => void;

const scroll: WorldState = { ...WORLD_DEFAULTS };
const view: WorldState = { ...WORLD_DEFAULTS }; // scroll + override, what everyone reads
let overrideT: number | null = null;
let scrubT = 0;
let peekT = 0;
let peekAmount = 0;
/** Scrubbing never goes past dusk: the night stays the secret page's. */
const SCRUB_MAX_T = 0.84;
const listeners = new Set<Listener>();

const emit = () => listeners.forEach((l) => l());

function refreshView() {
  Object.assign(view, scroll);
  if (overrideT !== null) view.t = overrideT;
  if (peekAmount > 0) view.t += (peekT - view.t) * peekAmount;
  if (scrubT !== 0 || peekAmount > 0) view.t = Math.min(SCRUB_MAX_T, Math.max(0, view.t + scrubT));
}

export const worldStore = {
  /** Live object: read fields, never mutate or keep across frames. */
  getWorld: (): Readonly<WorldState> => view,
  getTime: () => view.t,
  getOverride: () => overrideT,
  setScrollWorld(next: WorldState) {
    let changed = false;
    for (const k of WORLD_CHANNELS) {
      if (Math.abs(next[k] - scroll[k]) > 1e-4) {
        scroll[k] = next[k];
        changed = true;
      }
    }
    if (!changed) return;
    refreshView();
    emit();
  },
  setOverride(t: number | null) {
    overrideT = t;
    refreshView();
    emit();
  },
  /** Temporary time offset (the dragged record); 0 = none. */
  setScrub(dt: number) {
    if (dt === scrubT) return;
    scrubT = dt;
    refreshView();
    emit();
  },
  /** Lean the time toward `t` by `amount` (0…1); 0 = none. Experiment contentsPeek. */
  setPeek(t: number, amount: number) {
    if (t === peekT && amount === peekAmount) return;
    peekT = t;
    peekAmount = amount;
    refreshView();
    emit();
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

/** Back-compat alias used by the dev slider and /tokens. */
export const timeStore = {
  getTime: worldStore.getTime,
  setOverride: worldStore.setOverride,
  subscribe: worldStore.subscribe,
};

export function useSkyTime(): number {
  return useSyncExternalStore(worldStore.subscribe, worldStore.getTime, () => WORLD_DEFAULTS.t);
}

export function useTimeOverride(): number | null {
  return useSyncExternalStore(worldStore.subscribe, worldStore.getOverride, () => null);
}

/** Subscribe a non-React callback (e.g. DOM writes) to world changes; fires once immediately. */
export function onWorld(cb: (w: Readonly<WorldState>) => void): () => void {
  cb(view);
  return worldStore.subscribe(() => cb(view));
}
