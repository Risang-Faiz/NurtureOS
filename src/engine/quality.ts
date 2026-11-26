"use client";
/**
 * Render quality for the WebGL world, adjusted to the visitor's device.
 *
 *   2  full: up to 1.5× pixel density, all grass blades
 *   1  lighter: 1× pixel density
 *   0  lightest: 1× pixel density and half the grass
 *
 * AdaptiveQuality (src/effects/AdaptiveQuality.tsx) measures real frame times
 * and steps down when frames are slow. It never steps back up during a visit,
 * so the picture doesn't flip back and forth. The measured fps is published
 * here too, for the dev panel.
 */
import { useSyncExternalStore } from "react";

export type QualityLevel = 0 | 1 | 2;

let level: QualityLevel = 2;
let fps = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const quality = {
  level: () => level,
  fps: () => fps,
  stepDown() {
    if (level > 0) {
      level = (level - 1) as QualityLevel;
      emit();
    }
  },
  reportFps(v: number) {
    fps = v;
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

/** For UI (dev panel): `{ level, fps }`, refreshed about once a second. */
export function useQuality() {
  const l = useSyncExternalStore(quality.subscribe, quality.level, () => 2 as QualityLevel);
  const f = useSyncExternalStore(quality.subscribe, quality.fps, () => 0);
  return { level: l, fps: f };
}
