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
 * - Draws nothing until its shaders are compiled (WarmUp), and shows only once
 *   frames come steadily: behind the arrival clouds, or, if those had to open
 *   earlier, as a fade over the CSS sky.
 * - AdaptiveQuality lowers pixel density, then grass, if frames are slow.
 * - `lite` (behind /admin and /login): 1× pixel density, a lighter meadow,
 *   and only ~20 frames a second (enough for slow wind), none while the tab
 *   is hidden. Forms over it stay quick.
 */
import { Canvas, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useState } from "react";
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
import { WarmUp } from "./WarmUp";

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
  const [warm, setWarm] = useState(false);
  const [ready, setReady] = useState(false);
  const reduced = usePrefersReducedMotion();
  const still = reduced || lite;
  const onWarm = useCallback(() => setWarm(true), []);
  const onSteady = useCallback(() => setReady(true), []);

  return (
    <div
      aria-hidden
      className="world-fade pointer-events-none fixed inset-0 -z-10 transition-opacity duration-1000 ease-soft"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        frameloop={!warm ? "never" : still ? "demand" : "always"}
        dpr={lite ? 1 : [1, 1.5]}
        camera={{ fov: FOV, near: 0.05, far: 600, position: [0, 1, 8] }}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        // Shaders output final sRGB themselves.
        flat
        linear
      >
        <WarmUp warm={warm} still={still} onWarm={onWarm} onSteady={onSteady} />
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
