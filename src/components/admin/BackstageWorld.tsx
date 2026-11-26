"use client";
/**
 * The hill behind /admin and /login: the same sky engine and WebGL world as
 * the public site, pinned to one calm afternoon and in its lite mode (fewer
 * blades, ~20 fps, paused in hidden tabs; a still frame with reduced motion).
 *
 * Also holds the SVG filter for the glass "refraction" (a soft wobble of what
 * is behind a panel). Only Chromium browsers can use an SVG filter inside
 * backdrop-filter, so the filter is switched on there only
 * (html[data-refract]); other browsers keep plain frosted glass.
 */
import { useEffect } from "react";
import { WorldCanvasLazy } from "@/effects/WorldCanvasLazy";
import { BACKSTAGE_WORLD } from "@/engine/schedule";
import { SkyEngine } from "@/engine/SkyEngine";
import { SkyStill } from "@/engine/SkySection";

export function BackstageWorld() {
  useEffect(() => {
    const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands ?? [];
    if (!brands.some((b) => b.brand === "Chromium")) return;
    const html = document.documentElement;
    html.dataset.refract = "";
    return () => {
      delete html.dataset.refract;
    };
  }, []);

  return (
    <>
      <SkyEngine />
      <SkyStill world={BACKSTAGE_WORLD} />
      <WorldCanvasLazy lite />
      <svg aria-hidden width="0" height="0" className="absolute">
        <filter id="glass-refract" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="2" seed="7" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="soft" />
          <feDisplacementMap in="SourceGraphic" in2="soft" scale="26" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
    </>
  );
}
