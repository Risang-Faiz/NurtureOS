"use client";
/* three.js objects (uniforms) are GPU-side state mutated every frame, outside
   React rendering; that is the intended R3F pattern. */
/* eslint-disable react-hooks/immutability */
/**
 * CloudRush (prototype) — falling through the clouds, between the Opening and
 * Hello. Puffs grow from the middle of the screen and rush past until all is
 * white; then the cloud tears open in the middle and the meadow is below.
 * While it is white the camera quietly turns from looking up to looking down.
 *
 * How it works: one screen-filling quad over the world. Four layers of noise
 * zoom towards us, each fading in small and out big, so the zoom never ends.
 * How far they have zoomed comes from `world.dive`, i.e. from the scroll: the
 * faster you scroll the faster you fall, and scrolling back flies you back up.
 * Not drawn at all outside the fall. Reduced motion: a plain fade to white.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { sampleSky } from "@/engine/palette";
import { worldStore } from "@/engine/world-store";
import { GLSL_COMMON } from "./glsl/common";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  ${GLSL_COMMON}
  varying vec2 vUv;
  uniform float uDive;
  uniform float uZoom;
  uniform float uAspect;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSun;

  float puff(vec2 p) {
    return vnoise(p) * 0.56 + vnoise(p * 2.1 + 7.0) * 0.28 + vnoise(p * 4.3 + 3.0) * 0.16;
  }

  void main() {
    vec2 p = (vUv - vec2(0.5, 0.45)) * vec2(uAspect, 1.0);
    float r = length(p);
    float leaving = smoothstep(0.5, 0.62, uDive);

    float n = 0.0;
    float total = 0.0;
    for (int i = 0; i < 4; i++) {
      float z = uZoom + float(i) * 0.25;
      float k = fract(z);
      float w = sin(k * 3.14159);
      vec2 seed = vec2(float(i) * 17.3, floor(z) * 9.7);
      n += w * puff(p * exp2(3.0 - k * 3.4) + seed);
      total += w;
    }
    n /= total;

    // Going in: the cloud sea comes up from below. Coming out: a hole in the middle.
    float cover = smoothstep(0.05, 0.44, uDive) * (1.0 - smoothstep(0.58, 0.95, uDive));
    cover += (1.0 - leaving) * (0.5 - vUv.y) * 0.5 * cover * (1.0 - cover) * 4.0;
    cover -= leaving * (1.0 - smoothstep(0.0, 0.95, r)) * 0.55 * smoothstep(0.56, 0.7, uDive);
    float a = smoothstep(0.0, 0.26, n - mix(0.86, -0.08, clamp(cover, 0.0, 1.0)));
    if (a < 0.004) discard;

    vec3 shade = uHorizon * 0.55 + uMid * 0.2 + 0.12;
    vec3 col = mix(shade, vec3(1.0), smoothstep(0.32, 0.62, n));
    col += uSun * 0.12 * (1.0 - smoothstep(0.0, 0.9, r));
    gl_FragColor = vec4(ditherOut(toSrgb(min(col, 1.0)), gl_FragCoord.xy), a);
  }
`;

export function CloudRush({ reduced = false }: { reduced?: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uDive: { value: 0 },
          uZoom: { value: 0 },
          uAspect: { value: 1 },
          uMid: { value: new THREE.Vector3() },
          uHorizon: { value: new THREE.Vector3() },
          uSun: { value: new THREE.Vector3() },
        },
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state) => {
    const w = worldStore.getWorld();
    const on = w.dive > 0.05 && w.dive < 0.96;
    if (mesh.current) mesh.current.visible = on;
    if (!on) return;
    const s = sampleSky(w.t);
    const u = material.uniforms;
    u.uDive.value = w.dive;
    u.uZoom.value = reduced ? 0.3 : w.dive * 3.2 + state.clock.elapsedTime * 0.05;
    u.uAspect.value = aspect;
    u.uMid.value.set(...s.mid);
    u.uHorizon.value.set(...s.horizon);
    u.uSun.value.set(...s.sun);
  });

  return (
    <mesh ref={mesh} visible={false} frustumCulled={false} material={material} renderOrder={4}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
