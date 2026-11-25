import type { ReactNode } from "react";
import { CloudSliceTransition } from "@/effects/CloudSliceTransition";
import { DevTimeSlider } from "@/engine/DevTimeSlider";
import { SkyEngine } from "@/engine/SkyEngine";
import { WorldCanvasLazy } from "@/effects/WorldCanvasLazy";
import { SmoothScroll } from "@/lib/motion/SmoothScroll";

const isDev = process.env.NODE_ENV === "development";

/**
 * The public site: smooth scroll, the sky engine and the WebGL hill behind
 * every page; page changes travel through the sliced clouds.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <SmoothScroll>
      <SkyEngine />
      <WorldCanvasLazy />
      <CloudSliceTransition>{children}</CloudSliceTransition>
      {isDev && <DevTimeSlider />}
    </SmoothScroll>
  );
}
