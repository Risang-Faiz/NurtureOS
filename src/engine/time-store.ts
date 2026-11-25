"use client";
/**
 * Time store — the single "what time is it on the hill?" value.
 *
 * `scrollT` comes from the page position (SkyEngine). `overrideT` comes from the
 * dev slider; when set it wins. Shaders read `getTime()` every frame without
 * React re-renders; UI reads it through `useSkyTime()`.
 */
import { useSyncExternalStore } from "react";

type Listener = () => void;

let scrollT = 0;
let overrideT: number | null = null;
const listeners = new Set<Listener>();

const emit = () => listeners.forEach((l) => l());

export const timeStore = {
  getTime: () => overrideT ?? scrollT,
  getScrollTime: () => scrollT,
  getOverride: () => overrideT,
  setScrollTime(t: number) {
    if (Math.abs(t - scrollT) < 1e-4) return;
    scrollT = t;
    if (overrideT === null) emit();
  },
  setOverride(t: number | null) {
    overrideT = t;
    emit();
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function useSkyTime(): number {
  return useSyncExternalStore(timeStore.subscribe, timeStore.getTime, () => 0);
}

export function useTimeOverride(): number | null {
  return useSyncExternalStore(timeStore.subscribe, timeStore.getOverride, () => null);
}
