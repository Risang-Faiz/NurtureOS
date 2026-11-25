"use client";
/**
 * Section registry — which part of the page is which time of day.
 *
 * Each <SkySection t={…}> registers its element here. The sky engine reads the
 * list to turn "where am I on the page" into "what time is it". Registration
 * happens in effects, so routes hidden by Next's <Activity> drop out
 * automatically.
 */
import { useEffect, type RefObject } from "react";

export type SkyAnchor = { el: HTMLElement; t: number };

const anchors = new Set<SkyAnchor>();
let version = 0;

export const sectionRegistry = {
  list: () => anchors,
  version: () => version,
};

export function useRegisterSkyAnchor(ref: RefObject<HTMLElement | null>, t: number) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const anchor = { el, t };
    anchors.add(anchor);
    version++;
    return () => {
      anchors.delete(anchor);
      version++;
    };
  }, [ref, t]);
}
