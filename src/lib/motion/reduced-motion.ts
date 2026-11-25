"use client";
/**
 * Reduced motion — one place that answers "should this move?".
 * Reads the OS setting `prefers-reduced-motion` and keeps React in sync if
 * the visitor changes it while the page is open.
 */
import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** Non-React check, for effect setup code. Server → false. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(QUERY).matches;
}

/** React hook. Renders as `false` on the server, then corrects on the client. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}
