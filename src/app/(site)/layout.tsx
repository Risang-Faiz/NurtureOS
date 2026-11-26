import type { ReactNode } from "react";
import { SoundToggle } from "@/components/SoundToggle";
import { getSettings } from "@/content";
import { CloudSliceTransition } from "@/effects/CloudSliceTransition";
import { DevTimeSlider } from "@/engine/DevTimeSlider";
import { SkyEngine } from "@/engine/SkyEngine";
import { WorldCanvasLazy } from "@/effects/WorldCanvasLazy";
import { SmoothScroll } from "@/lib/motion/SmoothScroll";

const isDev = process.env.NODE_ENV === "development";

/** The sound pill, with the owner's default from /admin → Settings. */
async function Sound() {
  const settings = await getSettings();
  return <SoundToggle defaultOn={settings.soundDefaultOn} />;
}

/**
 * The public site: smooth scroll, the sky engine and the WebGL hill behind
 * every page; page changes travel through the sliced clouds; the ambient
 * sound pill sits bottom-left.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <SmoothScroll>
      <SkyEngine />
      <WorldCanvasLazy />
      <CloudSliceTransition>{children}</CloudSliceTransition>
      <Sound />
      {isDev && <DevTimeSlider />}
    </SmoothScroll>
  );
}
