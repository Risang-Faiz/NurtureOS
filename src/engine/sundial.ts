"use client";
/**
 * Sundial — what the letters (effects/SundialName) and the rest of the world
 * share: the text, a mask texture of it, where each row of letters stands, and
 * the thuds when they land.
 *
 * - Shadow: the mask is the word drawn once on a canvas. The ground looks up
 *   "is there a letter between me and the sun?" in it. A tiny second texture
 *   holds how high each letter's foot is, so shadows of falling letters close
 *   in on them as they land. No shadow map, no second render pass.
 * - Thuds: each landing sends a ring through the grass (Meadow), a puff of
 *   pixel specks (Motes) and a small jolt through the camera (CameraRig).
 */
import * as THREE from "three";

let text = "";
const listeners = new Set<() => void>();

export type Dust = { x: number; y: number; z: number; width: number; strength: number };

const jolt = { age: 9, strength: 0 };
const dust: Dust[] = [];

export const sundial = {
  getText: () => text,
  setText(next: string) {
    if (next === text) return;
    text = next;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  /** A letter hits the ground. */
  thud(d: Dust) {
    const slots = sundialUniforms.uThud.value;
    const oldest = slots.reduce((a, b) => (b.z > a.z ? b : a));
    oldest.set(d.x, d.z, 0, d.strength);
    jolt.age = 0;
    jolt.strength = d.strength;
    if (dust.length < 24) dust.push(d);
  },
  /** Landings the specks haven't answered yet. */
  takeDust: () => dust.splice(0),
  step(dt: number) {
    jolt.age += dt;
    for (const s of sundialUniforms.uThud.value) s.z = Math.min(9, s.z + dt);
  },
  /** How far the camera is knocked down right now, in metres. */
  jolt: () => (jolt.age > 0.8 ? 0 : jolt.strength * 0.13 * Math.exp(-jolt.age * 8) * Math.sin(jolt.age * 38 + 0.6)),
};

/** Columns of the foot-height texture; 2 rows, one per row of letters. */
export const FOOT_COLS = 256;
export const footHeights = new Float32Array(FOOT_COLS * 2);

function emptyMask() {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  t.needsUpdate = true;
  return t as THREE.Texture;
}
function footTexture() {
  const t = new THREE.DataTexture(footHeights, FOOT_COLS, 2, THREE.RedFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}

/** Shared uniform objects: put the SAME objects in every material that needs them. */
export const sundialUniforms = {
  uNameMask: { value: emptyMask() },
  /** World height of each letter's foot, by column. */
  uNameFoot: { value: footTexture() },
  /** Per row: centre x, z of the front face, width, height (metres); width 0 = no row. */
  uNameRow: { value: [new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1)] },
  /** Per row: bottom and top of its band in the mask. */
  uNameBand: { value: [new THREE.Vector2(0, 1), new THREE.Vector2(0, 1)] },
  /** Last landings: x, z, age (s), strength. */
  uThud: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 9, 0)) },
};

/** `sun` = unit vector towards the sun (z < 0). */
export const GLSL_NAME_SHADOW = /* glsl */ `
  uniform sampler2D uNameMask;
  uniform sampler2D uNameFoot;
  uniform vec4 uNameRow[2];
  uniform vec2 uNameBand[2];
  float nameShadow(vec3 p, vec3 sun) {
    float shade = 0.0;
    for (int r = 0; r < 2; r++) {
      vec4 row = uNameRow[r];
      float gap = p.z - row.y;
      if (row.z <= 0.0 || gap < 0.0) continue;
      // Walk from the ground towards the sun until we reach the letters' plane.
      float k = gap / max(-sun.z, 0.001);
      float u = (p.x + sun.x * k - row.x) / row.z + 0.5;
      if (u < 0.0 || u > 1.0) continue;
      float foot = textureLod(uNameFoot, vec2(u, (float(r) + 0.5) * 0.5), 0.0).r;
      float up = (p.y + sun.y * k - foot) / row.w;
      if (up > 1.0 || up < -0.2) continue;
      // Softer the further it falls, like a real shadow.
      vec2 uv = vec2(u, mix(uNameBand[r].x, uNameBand[r].y, max(up, 0.0)));
      float a = textureLod(uNameMask, uv, clamp(gap * 0.2, 0.0, 3.5)).a;
      shade = max(shade, a * exp(-gap * 0.012));
    }
    return shade;
  }
`;
