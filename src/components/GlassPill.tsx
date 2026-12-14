"use client";
/**
 * Experiment glassPills (docs/experiments.md): a small public pill (Say hi,
 * Sound, Back) shown as Glisse liquid glass.
 *
 * How it works: the page first renders the plain pill (`plain`), exactly as
 * before. After load, if the experiment is on and the visitor has not asked
 * for reduced motion, the Glisse package is fetched on its own (so it never
 * delays the first paint) and the pill is swapped for a piece of Glass that
 * holds `face`: the same link or button, minus its painted background.
 * Chrome/Edge bend the sky behind it; Safari/Firefox get frosted glass. With
 * a mouse the glass answers a press (`interactive`); on touch it stays still.
 */
import type { GlassProps } from "glisse";
import { useEffect, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import { experiments } from "@/lib/experiments";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

/** The site's cloud white with a breath of sky, see-through enough for the glass to read. */
const TINT = "rgb(240 245 253 / 0.74)";

const FINE = "(hover: hover) and (pointer: fine)";
function subscribeFine(onChange: () => void) {
  const mq = window.matchMedia(FINE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const useFinePointer = () =>
  useSyncExternalStore(subscribeFine, () => window.matchMedia(FINE).matches, () => false);

type GlassComponent = ComponentType<GlassProps & { "data-theme"?: string }>;
let loaded: GlassComponent | null = null;

/**
 * `wrapClassName` places the glass (fixed corner, show/hide): it goes on a plain
 * outer div, because Glisse's own stylesheet sets `position: relative` on the glass.
 */
export function GlassPill({ wrapClassName, plain, face }: { wrapClassName?: string; plain: ReactNode; face: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const fine = useFinePointer();
  const want = experiments.glassPills && !reduced;
  const [Glass, setGlass] = useState<GlassComponent | null>(null);

  useEffect(() => {
    if (!want || Glass) return;
    if (loaded) {
      const g = loaded;
      queueMicrotask(() => setGlass(() => g));
      return;
    }
    let live = true;
    import("glisse").then((m) => {
      loaded = m.Glass as GlassComponent;
      if (live) setGlass(() => loaded);
    });
    return () => {
      live = false;
    };
  }, [want, Glass]);

  if (!want || !Glass) return plain;
  const glass = (
    <Glass data-theme="light" interactive={fine} tint={TINT} className="glisse-pill">
      {face}
    </Glass>
  );
  return wrapClassName ? <div className={wrapClassName}>{glass}</div> : glass;
}
