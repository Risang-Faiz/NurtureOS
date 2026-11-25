"use client";
/**
 * Section registry — which part of the page is which state of the world.
 *
 * Each <SkySection world={…}> registers its element and the channels it sets
 * (time of day, horizon, clouds…). The engine blends every channel between the
 * sections that define it. Registration happens in effects, so routes hidden by
 * Next's <Activity> drop out automatically.
 */
import { useEffect, type RefObject } from "react";
import type { WorldState } from "./world-store";

export type AnchorValues = Partial<WorldState>;
export type SkyAnchor = { el: HTMLElement; values: AnchorValues; still: boolean };

const anchors = new Set<SkyAnchor>();
let version = 0;

export const sectionRegistry = {
  list: () => anchors,
  version: () => version,
};

export function useRegisterSkyAnchor(ref: RefObject<HTMLElement | null>, valuesKey: string, still = false) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const anchor: SkyAnchor = { el, values: JSON.parse(valuesKey) as AnchorValues, still };
    anchors.add(anchor);
    version++;
    return () => {
      anchors.delete(anchor);
      version++;
    };
  }, [ref, valuesKey, still]);
}
