"use client";
/**
 * WorldCanvas — the ONE WebGL canvas behind the whole site.
 *
 * Holds the sky (+ sun + sliced clouds), the camera rig and the meadow. Every
 * layer reads the world store each frame, so nothing re-renders through React.
 *
 * - Normal: frameloop "always" (clouds drift, grass waves). The browser pauses
 *   it in background tabs.
 * - Reduced motion: frameloop "demand"; a frame is drawn only when the world
 *   changes (i.e. when the visitor scrolls), with time frozen.
 * - Fades in once the GPU is ready; the CSS sky shows until then.
 * - AdaptiveQuality lowers pixel density, then grass, if frames are slow.
 * - `lite` (behind /admin and /login): 1× pixel density, a lighter meadow,
 *   and only ~20 frames a second (enough for slow wind), none while the tab
 *   is hidden. Forms over it stay quick.
 */
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { worldStore } from "@/engine/world-store";
import { FOV } from "@/engine/projection";
import { experiments } from "@/lib/experiments";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";
import { AdaptiveQuality } from "./AdaptiveQuality";
import { CameraRig } from "./CameraRig";
import { CloudRush } from "./CloudRush";
import { Meadow } from "./Meadow";
import { Motes } from "./Motes";
import { SkyDome } from "./SkyDome";
import { SundialName } from "./SundialName";

function InvalidateOnWorld() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => worldStore.subscribe(() => invalidate()), [invalidate]);
  return null;
}

/** Draws a frame ~`fps` times a second while the tab is visible (lite mode). */
function SlowLoop({ fps }: { fps: number }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) invalidate();
    }, 1000 / fps);
    return () => window.clearInterval(id);
  }, [invalidate, fps]);
  return null;
}

export default function WorldCanvas({ lite = false }: { lite?: boolean }) {
  const [ready, setReady] = useState(false);
  const reduced = usePrefersReducedMotion();

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-1000 ease-soft"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        frameloop={reduced || lite ? "demand" : "always"}
        dpr={lite ? 1 : [1, 1.5]}
        camera={{ fov: FOV, near: 0.05, far: 600, position: [0, 1, 8] }}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        // Shaders output final sRGB themselves.
        flat
        linear
        onCreated={() => setReady(true)}
      >
        <InvalidateOnWorld />
        {!reduced && !lite && <AdaptiveQuality />}
        {!reduced && lite && <SlowLoop fps={20} />}
        <CameraRig reduced={reduced} />
        <SkyDome reduced={reduced} />
        <Meadow reduced={reduced} lite={lite} />
        {experiments.sundialName && !lite && <SundialName reduced={reduced} />}
        {experiments.sundialName && !lite && <CloudRush reduced={reduced} />}
        {!reduced && !lite && <Motes />}
      </Canvas>
    </div>
  );
}
