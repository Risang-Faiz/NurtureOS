"use client";
/* three.js objects (uniforms) are GPU-side state mutated every frame, outside
   React rendering; that is the intended R3F pattern. */
/* eslint-disable react-hooks/immutability */
/**
 * SundialName (prototype) — the owner's name as house-high letters standing in
 * the meadow. The sun is behind them, so their shadow falls towards us and
 * sweeps over the grass as the day moves: the name is a sundial.
 *
 * How it works:
 * - The word is drawn once on a 2D canvas (the site's own font) = the mask.
 * - The letters are that mask stacked in thin slices, in one
 *   instanced draw call: it reads as solid 3D type for any name, without
 *   loading a 3D font. The front slice is the shaded face, the others are the
 *   sides, lit where they turn towards the sun.
 * - Slices follow the ground, and `world.name` (0…1) lifts them out of it.
 * - The shadow itself is drawn by the ground and the blades (engine/sundial.ts).
 * - The real <h1> stays in the page for screen readers and as the fallback;
 *   it turns invisible only once the letters are ready (html[data-sundial]).
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { sampleSky } from "@/engine/palette";
import { CAMERA_Z, FOV } from "@/engine/projection";
import { sundial, sundialUniforms } from "@/engine/sundial";
import { worldStore } from "@/engine/world-store";
import { GLSL_COMMON } from "./glsl/common";

const SLICES = 18;
/** Metres from the camera to the letters: further back on narrow screens, or the name would be tiny and too low. */
const distanceFor = (aspect: number) => 22 + 16 * Math.min(1, Math.max(0, (1.3 - aspect) / 0.8));
const TEX_W = 2048;

const vertex = /* glsl */ `
  ${GLSL_COMMON}
  attribute float aSlice; // 0 back … 1 front
  uniform vec4 uNameBox;
  uniform float uNameRise;
  uniform float uDepth;
  varying vec2 vUv;
  varying float vSlice;
  varying float vDist;
  varying float vUp;
  void main() {
    float x = uNameBox.x + position.x * uNameBox.z;
    float z = uNameBox.y - (1.0 - aSlice) * uDepth;
    float up = (uv.y - (1.0 - uNameRise)) * uNameBox.w;
    vec3 w = vec3(x, hill(vec2(x, uNameBox.y)) + up, z);
    vUv = uv;
    vSlice = aSlice;
    vUp = up;
    vec4 mv = viewMatrix * vec4(w, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  ${GLSL_COMMON}
  uniform sampler2D uNameMask;
  uniform vec4 uNameBox;
  uniform vec3 uSky;
  uniform vec3 uFog;
  uniform vec3 uSun;
  uniform vec3 uGrass;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying float vSlice;
  varying float vDist;
  varying float vUp;
  void main() {
    if (vUp < -0.4) discard;
    float m = texture2D(uNameMask, vUv).a;
    float e = max(fwidth(m), 0.02);
    float a = smoothstep(0.5 - e, 0.5 + e, m);
    if (a < (vSlice > 0.99 ? 0.02 : 0.5)) discard;
    if (vSlice <= 0.99) a = 1.0;

    vec3 col;
    if (vSlice > 0.99) {
      // The face looks at us, away from the sun: open shade, sky above, grass below.
      float h = clamp(vUp / uNameBox.w, 0.0, 1.0);
      vec3 shade = mix(uFog, uSky, 0.35) * 0.5 + 0.44;
      col = mix(shade * 0.72 + uGrass * 0.2, shade * 1.12, smoothstep(0.0, 0.55, h));
    } else {
      // The sides: which way does this edge turn?
      vec2 px = vec2(12.0 / ${TEX_W}.0, 12.0 / ${TEX_W}.0 * uNameBox.z / uNameBox.w);
      vec2 g = vec2(
        textureLod(uNameMask, vUv - vec2(px.x, 0.0), 3.5).a - textureLod(uNameMask, vUv + vec2(px.x, 0.0), 3.5).a,
        textureLod(uNameMask, vUv - vec2(0.0, px.y), 3.5).a - textureLod(uNameMask, vUv + vec2(0.0, px.y), 3.5).a
      );
      vec2 n = length(g) > 0.001 ? normalize(g) : vec2(0.0);
      float lit = max(dot(n, uSunDir.xy), 0.0);
      col = mix(uFog, uSky, 0.6) * 0.3 + 0.08 + uSun * lit * 1.1;
    }
    float f = 1.0 - exp(-vDist * 0.004);
    col = mix(col, uFog, f);
    gl_FragColor = vec4(ditherOut(toSrgb(col), gl_FragCoord.xy), a);
  }
`;

type Mask = { texture: THREE.Texture; ratio: number };

/** Draw the word edge to edge; the baseline is the bottom of the picture. */
async function drawMask(text: string): Promise<Mask> {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-instrument-sans") || "sans-serif";
  const font = (px: number) => `700 ${px}px ${family}`;
  await document.fonts.load(font(300), text).catch(() => undefined);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const pad = 24;
  const setup = (px: number) => {
    ctx.font = font(px);
    ctx.letterSpacing = `${(-0.02 * px).toFixed(1)}px`;
  };
  setup(300);
  const px = (300 * (TEX_W - pad * 2)) / ctx.measureText(text).width;
  setup(px);
  const m = ctx.measureText(text);
  canvas.width = TEX_W;
  canvas.height = Math.ceil(m.actualBoundingBoxAscent + pad);
  setup(px); // resizing the canvas resets its state
  ctx.fillStyle = "#fff";
  ctx.fillText(text, pad, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return { texture, ratio: canvas.width / canvas.height };
}

function sliceGeometry() {
  const plane = new THREE.PlaneGeometry(1, 1, 48, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = plane.index;
  g.setAttribute("position", plane.getAttribute("position"));
  g.setAttribute("uv", plane.getAttribute("uv"));
  const s = new Float32Array(SLICES);
  // Sides front to back (hidden ones are skipped by the depth test); the face
  // itself last, so its soft edge blends over the sides and not over the grass.
  for (let i = 0; i < SLICES - 1; i++) s[i] = 1 - (i + 1) / (SLICES - 1);
  s[SLICES - 1] = 1;
  g.setAttribute("aSlice", new THREE.InstancedBufferAttribute(s, 1));
  g.instanceCount = SLICES;
  return g;
}

export function SundialName() {
  const text = useSyncExternalStore(sundial.subscribe, sundial.getText, () => "");
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const invalidate = useThree((s) => s.invalidate);
  const [mask, setMask] = useState<Mask | null>(null);

  const geometry = useMemo(() => sliceGeometry(), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          ...sundialUniforms,
          uDepth: { value: 1 },
          uSky: { value: new THREE.Vector3() },
          uFog: { value: new THREE.Vector3() },
          uSun: { value: new THREE.Vector3() },
          uGrass: { value: new THREE.Vector3() },
          uSunDir: { value: new THREE.Vector3(0, 1, -1) },
        },
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useEffect(() => {
    if (!text) return;
    let dropped = false;
    let made: Mask | null = null;
    drawMask(text).then((m) => {
      if (dropped) return m.texture.dispose();
      made = m;
      sundialUniforms.uNameMask.value = m.texture;
      document.documentElement.setAttribute("data-sundial", "");
      setMask(m);
      invalidate();
    });
    return () => {
      dropped = true;
      document.documentElement.removeAttribute("data-sundial");
      sundialUniforms.uNameRise.value = 0;
      setMask(null);
      made?.texture.dispose();
    };
  }, [text, invalidate]);

  useFrame(() => {
    const w = worldStore.getWorld();
    const s = sampleSky(w.t);
    const u = material.uniforms;
    if (mask) {
      const distance = distanceFor(aspect);
      const visible = 2 * distance * Math.tan(((FOV / 2) * Math.PI) / 180) * aspect;
      const width = Math.min(visible * 0.84, 6 * mask.ratio, 21);
      sundialUniforms.uNameBox.value.set(0, CAMERA_Z - distance, width, width / mask.ratio);
      u.uDepth.value = (width / mask.ratio) * 0.24;
    }
    sundialUniforms.uNameRise.value = mask ? w.name : 0;
    u.uSky.value.set(...s.mid);
    u.uFog.value.set(...s.horizon);
    u.uSun.value.set(...s.sun);
    u.uGrass.value.set(...s.grass);
    u.uSunDir.value.set((s.sunX - 0.5) * 2, Math.max(s.sunY, 0.05) * 1.4, -1).normalize();
  });

  return mask ? <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={2} /> : null;
}

/** Placed by the Hero: tells the world which name to put up. */
export function SundialText({ text }: { text: string }) {
  useEffect(() => {
    sundial.setText(text);
    return () => sundial.setText("");
  }, [text]);
  return null;
}
