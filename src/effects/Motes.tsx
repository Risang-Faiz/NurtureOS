"use client";
/* three.js buffers are GPU-side state mutated every frame, outside React
   rendering; that is the intended R3F pattern. */
/* eslint-disable react-hooks/immutability */
/**
 * Motes — tiny pixel specks blown off the grass by the cursor's gust
 * (engine/wind.ts), or thrown up where a sundial letter lands. The brief's "digital particles in the grass": the
 * technology layer showing through nature. Not the dither assembly (ref 12),
 * so it doesn't count towards the 3 dither places.
 *
 * How it works:
 * - A pool of points drawn straight in screen space (one draw call, no
 *   depth test). While the gust is strong and over the grass, a few specks
 *   spawn near its centre, fly off the way it blows and a little upward,
 *   flicker, and fade within about two seconds.
 * - Square points (a pixel, not a soft dot), in warm sunlit white.
 * - Off on touch screens, with reduced motion and on the slowest quality
 *   level (the wind itself is off there too).
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { quality } from "@/engine/quality";
import { sundial } from "@/engine/sundial";
import { wind } from "@/engine/wind";
import { worldStore } from "@/engine/world-store";

const N = 160;
const PER_LANDING = 14;
const foot = new THREE.Vector3();

export function Motes() {
  const dpr = useThree((s) => s.viewport.dpr);
  const { geo, mat, pos, alpha, vel, life } = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const alpha = new Float32Array(N);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uSize: { value: 2 } },
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        uniform float uSize;
        varying float vA;
        void main() {
          vA = aAlpha;
          gl_PointSize = uSize;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          if (vA <= 0.0) discard;
          gl_FragColor = vec4(1.0, 0.97, 0.86, vA);
        }
      `,
    });
    return { geo, mat, pos, alpha, vel: new Float32Array(N * 2), life: new Float32Array(N * 2) };
  }, []);

  useEffect(() => wind.start(), []);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    mat.uniforms.uSize.value = Math.round(2 * dpr);
    const g = wind.get();
    const horizonNdc = worldStore.getWorld().horizon * 2 - 1;
    // Spawn: a few per second while the gust is strong and over the grass.
    if (quality.level() > 0 && g.amt > 0.3 && g.y < horizonNdc - 0.05 && Math.random() < g.amt * dt * 22) {
      for (let i = 0; i < N; i++) {
        if (life[i * 2] > 0) continue;
        pos[i * 3] = g.x + (Math.random() - 0.5) * 0.12;
        pos[i * 3 + 1] = g.y + (Math.random() - 0.5) * 0.06;
        vel[i * 2] = g.vx * (0.25 + Math.random() * 0.25) + (Math.random() - 0.5) * 0.08;
        vel[i * 2 + 1] = 0.12 + Math.random() * 0.22;
        life[i * 2] = life[i * 2 + 1] = 1.1 + Math.random() * 1.1;
        break;
      }
    }
    // A letter landed: specks jump up along its foot and fall back.
    for (const d of sundial.takeDust()) {
      if (quality.level() === 0) continue;
      let left = PER_LANDING;
      for (let i = 0; i < N && left > 0; i++) {
        if (life[i * 2] > 0) continue;
        left--;
        const side = Math.random() * 2 - 1;
        foot.set(d.x + side * d.width * 0.6, d.y, d.z + 0.3).project(state.camera);
        pos[i * 3] = foot.x;
        pos[i * 3 + 1] = foot.y;
        vel[i * 2] = side * (0.12 + Math.random() * 0.3);
        vel[i * 2 + 1] = (0.15 + Math.random() * 0.4) * (0.4 + d.strength * 0.6);
        life[i * 2] = life[i * 2 + 1] = 0.7 + Math.random() * 1.1;
      }
    }
    let any = false;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < N; i++) {
      if (life[i * 2] <= 0) {
        alpha[i] = 0;
        continue;
      }
      any = true;
      life[i * 2] -= dt;
      pos[i * 3] += vel[i * 2] * dt;
      pos[i * 3 + 1] += vel[i * 2 + 1] * dt;
      vel[i * 2] *= Math.exp(-dt * 0.8);
      vel[i * 2 + 1] -= 0.05 * dt; // drifts, then sinks a little
      const k = Math.max(0, life[i * 2] / life[i * 2 + 1]);
      const flicker = 0.65 + 0.35 * Math.sin(t * 19 + i * 2.1);
      alpha[i] = Math.min(1, k * 2.2) * Math.min(1, (1 - k) * 8) * flicker * 0.9;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aAlpha.needsUpdate = true;
    geo.setDrawRange(0, any ? N : 0);
  });

  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />;
}
