"use client";
/**
 * Arrival — what the first visit waits for, and when the clouds open.
 *
 * Each part of the site reports its own stage when it has really happened
 * (`arrival.done("shaders")`); effects/Arrival.tsx lights one star per finished
 * stage and opens the clouds. Entrances use `onArrival(cb)`: it runs cb when
 * the clouds start to open, or right away when there are none (page changes).
 * The clouds' own state lives on <html data-arriving> (lib/arrival-script.ts).
 */

/** In the order they usually finish; the stars only show how many are done. */
export const ARRIVAL_STAGES = ["fonts", "world", "shaders", "frames", "pictures"] as const;
export type ArrivalStage = (typeof ARRIVAL_STAGES)[number];

declare global {
  interface Window {
    __arrival?: { since: number; open: () => void };
  }
}

const finished = new Set<ArrivalStage>();
const listeners = new Set<() => void>();

export const arrival = {
  done(...stages: ArrivalStage[]) {
    const before = finished.size;
    stages.forEach((s) => finished.add(s));
    if (finished.size !== before) listeners.forEach((l) => l());
  },
  count: () => finished.size,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

/** Are the arrival clouds still closed? */
export function isArriving(): boolean {
  const s = document.documentElement.dataset.arriving;
  return s === "wait" || s === "ready";
}

/** Run `cb` once the clouds start to open; at once if they aren't closed. Returns a cancel function. */
export function onArrival(cb: () => void): () => void {
  if (!isArriving()) {
    cb();
    return () => {};
  }
  window.addEventListener("arrival:open", cb, { once: true });
  return () => window.removeEventListener("arrival:open", cb);
}
