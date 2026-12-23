"use client";
/**
 * Sundial — what the letters (effects/SundialName) and the grass
 * (effects/Meadow) share: the text itself, a mask texture of it, and where it
 * stands. The mask is the word drawn once on a canvas; the letters are cut out
 * of it, and the ground looks up "is there a letter between me and the sun?"
 * in the same mask. No shadow map, no second render pass.
 */
import * as THREE from "three";

let text = "";
const listeners = new Set<() => void>();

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
};

function emptyMask() {
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  t.needsUpdate = true;
  return t as THREE.Texture;
}

/** Shared uniform objects: put the SAME objects in every material that needs them. */
export const sundialUniforms = {
  uNameMask: { value: emptyMask() },
  /** centre x, z of the front face, width, height (metres) */
  uNameBox: { value: new THREE.Vector4(0, -14, 1, 1) },
  /** 0 = sunk in the ground, 1 = standing */
  uNameRise: { value: 0 },
};

/** Needs GLSL_COMMON (hill) before it. `sun` = unit vector towards the sun (z < 0). */
export const GLSL_NAME_SHADOW = /* glsl */ `
  uniform sampler2D uNameMask;
  uniform vec4 uNameBox;
  uniform float uNameRise;
  float nameShadow(vec3 p, vec3 sun) {
    float gap = p.z - uNameBox.y;
    if (uNameRise < 0.01 || gap < 0.0) return 0.0;
    // Walk from the ground towards the sun until we reach the letters' plane.
    float k = gap / max(-sun.z, 0.001);
    float x = p.x + sun.x * k;
    float up = p.y + sun.y * k - hill(vec2(x, uNameBox.y));
    vec2 uv = vec2((x - uNameBox.x) / uNameBox.z + 0.5, up / uNameBox.w + 1.0 - uNameRise);
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
    // Softer the further it falls, like a real shadow.
    float a = textureLod(uNameMask, vec2(uv.x, max(uv.y, 0.0)), clamp(gap * 0.2, 0.0, 3.5)).a;
    return a * exp(-gap * 0.012);
  }
`;
