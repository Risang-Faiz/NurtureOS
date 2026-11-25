"use client";
/**
 * <SkySection world={{ t: 0.25, horizon: 0.3 }}> — a page section that "is" a
 * certain state of the world. When the section's middle reaches the middle of
 * the screen, the world shows exactly these values; between sections every
 * channel blends smoothly. Channels a section leaves out are blended between
 * the neighbours that do set them.
 *
 * <SkyStill world={…}/> pins a whole page to one state (e.g. /tokens, secret page).
 */
import { useRef, type ComponentPropsWithoutRef } from "react";
import { useRegisterSkyAnchor, type AnchorValues } from "./sections";

type Props = ComponentPropsWithoutRef<"section"> & { world: AnchorValues };

export function SkySection({ world, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  useRegisterSkyAnchor(ref, JSON.stringify(world));
  return <section ref={ref} {...rest} />;
}

export function SkyStill({ world }: { world: AnchorValues }) {
  const ref = useRef<HTMLSpanElement>(null);
  useRegisterSkyAnchor(ref, JSON.stringify(world), true);
  return <span ref={ref} hidden aria-hidden />;
}
