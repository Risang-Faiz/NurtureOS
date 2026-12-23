"use client";
/* three.js objects (camera, uniforms) are GPU-side state mutated every frame,
   outside React rendering; that is the intended R3F pattern. */
/* eslint-disable react-hooks/immutability */
/**
 * CameraRig — stands the camera on the hill and points it.
 * Height = ground height + world.eye. Pitch is solved so the horizon lands
 * exactly at world.horizon on screen (looking up in the Opening, level on the
 * hill). On phones, tilting the phone (engine/tilt.ts) slides the camera a
 * little sideways and turns it back towards the middle, so the near grass
 * moves more than the far hills against the sky (parallax); eased, never
 * shaky. When a sundial letter lands, the camera takes a short knock.
 * Reduced motion: never lifted high above the hill. Renders nothing.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { PerspectiveCamera } from "three";
import { CAMERA_Z, FOV, hillHeight, pitchForHorizon } from "@/engine/projection";
import { sundial } from "@/engine/sundial";
import { phoneTilt } from "@/engine/tilt";
import { worldStore } from "@/engine/world-store";

const GROUND_AT_CAMERA = hillHeight(0, CAMERA_Z);

export function CameraRig({ reduced = false }: { reduced?: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;

  useEffect(() => {
    camera.rotation.order = "YXZ";
    camera.fov = FOV;
    camera.near = 0.05;
    camera.far = 600;
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => phoneTilt.start(), []);

  const lean = useRef({ x: 0, y: 0 });
  useFrame((_, delta) => {
    const w = worldStore.getWorld();
    const tilt = phoneTilt.get();
    const k = Math.min(1, delta * 4);
    lean.current.x += (tilt.x - lean.current.x) * k;
    lean.current.y += (tilt.y - lean.current.y) * k;
    const { x, y } = lean.current;
    camera.position.set(x * 0.35, GROUND_AT_CAMERA + (reduced ? Math.min(w.eye, 7) : w.eye) - sundial.jolt(), CAMERA_Z);
    camera.rotation.set(pitchForHorizon(w.horizon) + y * 0.012, -x * 0.02, 0);
  });

  return null;
}
