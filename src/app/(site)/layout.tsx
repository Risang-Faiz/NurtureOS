import type { ReactNode } from "react";
import { SoundToggle } from "@/components/SoundToggle";
import { TabMood } from "@/components/TabMood";
import { getProfile, getSettings, getTracks } from "@/content";
import { CloudSliceTransition } from "@/effects/CloudSliceTransition";
import { SignalGlitch } from "@/effects/SignalGlitch";
import { DevTimeSlider } from "@/engine/DevTimeSlider";
import { SkyEngine } from "@/engine/SkyEngine";
import { WorldCanvasLazy } from "@/effects/WorldCanvasLazy";
import { experiments } from "@/lib/experiments";
import { SmoothScroll } from "@/lib/motion/SmoothScroll";

const isDev = process.env.NODE_ENV === "development";

/** The sound pill, with the owner's default from /admin → Settings (and the records, experiment recordMusic). */
async function Sound() {
  const [settings, tracks] = await Promise.all([getSettings(), experiments.recordMusic ? getTracks() : []]);
  return <SoundToggle defaultOn={settings.soundDefaultOn} tracks={tracks} />;
}

/** Tab icon / away title by time of day + the console hello (needs the contact email). */
async function Mood() {
  const profile = await getProfile();
  return <TabMood email={profile.contactEmail} />;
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
      <Mood />
      <SignalGlitch />
      {isDev && <DevTimeSlider />}
    </SmoothScroll>
  );
}
