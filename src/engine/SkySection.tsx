"use client";
/**
 * <SkySection t={0.25}> — a page section that "is" a certain time of day.
 * When this section's middle reaches the middle of the screen, the sky shows
 * time `t`; between two sections the sky blends smoothly.
 *
 * <SkyStill t={…}/> pins a whole page to one time (e.g. /tokens, secret page).
 */
import { useRef, type ComponentPropsWithoutRef } from "react";
import { useRegisterSkyAnchor } from "./sections";

type Props = ComponentPropsWithoutRef<"section"> & { t: number };

export function SkySection({ t, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  useRegisterSkyAnchor(ref, t);
  return <section ref={ref} data-sky-time={t} {...rest} />;
}

export function SkyStill({ t }: { t: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useRegisterSkyAnchor(ref, t);
  return <span ref={ref} hidden aria-hidden data-sky-still={t} />;
}
