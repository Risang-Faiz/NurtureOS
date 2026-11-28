"use client";
/**
 * DitherCover — the project page's cover reveal (ref 12, special moment #2).
 *
 * How it works:
 * - DitherPortrait assembles the cover from pixel crosses on a dark frame as
 *   it scrolls into view (bottom rows first, as if blown up from the grass).
 * - When the last cross lands (onAssembled), the real photo fades in over it
 *   and the crosses fade out: "technology layer" first, then the human picture.
 * - The photo is a normal next/image underneath the effect, so it has alt text
 *   and works for SEO / no-JS; the canvas is decorative (aria-hidden).
 * - Reduced motion / images without CORS: onAssembled fires at once, the photo
 *   simply shows.
 */
import Image from "next/image";
import { useState } from "react";
import type { ImageAsset } from "@/content/types";
import { skipOptimizer } from "@/lib/images";
import { DitherPortrait } from "./DitherPortrait";

export function DitherCover({
  image,
  className = "",
  preload = false,
  flightTarget = false,
}: {
  image: ImageAsset;
  className?: string;
  preload?: boolean;
  /** Where a Work card's flying picture lands (CloudSliceTransition). */
  flightTarget?: boolean;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div data-flight-target={flightTarget ? "" : undefined} className={`relative overflow-hidden bg-ink ${className}`}>
      <Image
        src={image.url}
        alt={image.alt}
        width={image.width}
        height={image.height}
        preload={preload}
        unoptimized={skipOptimizer(image.url)}
        sizes="(min-width: 1280px) 1200px, 100vw"
        className={`absolute inset-0 h-full w-full object-cover transition-[opacity,scale] duration-[1.6s] ease-soft ${
          revealed ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
        }`}
      />
      <div aria-hidden className={`absolute inset-0 transition-opacity duration-[1.6s] ease-soft ${revealed ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        <DitherPortrait src={image.url} alt="" cell={9} className="h-full w-full" onAssembled={() => setRevealed(true)} />
      </div>
    </div>
  );
}
