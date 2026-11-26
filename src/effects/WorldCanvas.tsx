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
 */
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { worldStore } from "@/engine/world-store";
import { FOV } from "@/engine/projection";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";
import { AdaptiveQuality } from "./AdaptiveQuality";
import { CameraRig } from "./CameraRig";
import { Meadow } from "./Meadow";
import { SkyDome } from "./SkyDome";

function InvalidateOnWorld() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => worldStore.subscribe(() => invalidate()), [invalidate]);
  return null;
}

export default function WorldCanvas() {
  const [ready, setReady] = useState(false);
  const reduced = usePrefersReducedMotion();

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-1000 ease-soft"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        frameloop={reduced ? "demand" : "always"}
        dpr={[1, 1.5]}
        camera={{ fov: FOV, near: 0.05, far: 600, position: [0, 1, 8] }}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        // Shaders output final sRGB themselves.
        flat
        linear
        onCreated={() => setReady(true)}
      >
        <InvalidateOnWorld />
        {!reduced && <AdaptiveQuality />}
        <CameraRig />
        <SkyDome reduced={reduced} />
        <Meadow reduced={reduced} />
      </Canvas>
    </div>
  );
}
