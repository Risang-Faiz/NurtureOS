"use client";
/* three.js objects (camera, uniforms) are GPU-side state mutated every frame,
   outside React rendering; that is the intended R3F pattern. */
/* eslint-disable react-hooks/immutability */
/**
 * CameraRig — stands the camera on the hill and points it.
 * Height = ground height + world.eye. Pitch is solved so the horizon lands
 * exactly at world.horizon on screen (looking up in the Opening, level on the
 * hill). Renders nothing.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import type { PerspectiveCamera } from "three";
import { CAMERA_Z, FOV, hillHeight, pitchForHorizon } from "@/engine/projection";
import { worldStore } from "@/engine/world-store";

const GROUND_AT_CAMERA = hillHeight(0, CAMERA_Z);

export function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;

  useEffect(() => {
    camera.rotation.order = "YXZ";
    camera.fov = FOV;
    camera.near = 0.05;
    camera.far = 600;
    camera.updateProjectionMatrix();
  }, [camera]);

  useFrame(() => {
    const w = worldStore.getWorld();
    camera.position.set(0, GROUND_AT_CAMERA + w.eye, CAMERA_Z);
    camera.rotation.set(pitchForHorizon(w.horizon), 0, 0);
  });

  return null;
}
