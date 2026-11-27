"use client";
/* three.js objects (camera, uniforms) are GPU-side state mutated every frame,
   outside React rendering; that is the intended R3F pattern. */
/* eslint-disable react-hooks/immutability */
/**
 * SkyDome — sky, sun and cloud bank in ONE full-screen pass (ref 1 + ref 2).
 *
 * How it works:
 * - A screen-covering quad (drawn first, no depth) paints a three-stop sky
 *   gradient. The gradient is measured from the *horizon line* (world.horizon),
 *   so when the camera looks up (Opening) the bottom of the screen is mid-sky,
 *   and when we stand on the hill the haze sits exactly where the ground's fog
 *   ends — the seam disappears.
 * - The sun: a small disc, a soft halo, and a warm wash along the horizon that
 *   grows as the sun drops. Its screen position comes from sunBase()/sunScreen()
 *   in engine/projection.ts, the same maths the DOM sun-arc uses.
 * - Clouds are composited on top (see glsl/clouds.ts for the slicing).
 * - Night (secret page): a star field fades in as t passes 0.84 (glsl/stars.ts).
 * - Opening: the whole sky is seen through crystal glass (glsl/glass.ts):
 *   the sky lookup is shifted per pixel, then rims, glints, ripple crests and
 *   the shockwave are added. Cursor ripples come from a LiquidField (same
 *   model as the portrait) uploaded as a small texture; the boom fires once
 *   when the Opening first shows, pulses follow while it stays on screen.
 * - Final colour gets a 4×4 Bayer dither: no banding, and a faint pixel grain.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { sampleSky } from "@/engine/palette";
import { MAX_STRIPS, STAR_POS, stripCount, stripOffsets, sunBase, sunScreen } from "@/engine/projection";
import { worldStore } from "@/engine/world-store";
import { GLSL_CLOUDS } from "./glsl/clouds";
import { GLSL_COMMON } from "./glsl/common";
import { GLSL_GLASS } from "./glsl/glass";
import { LiquidField } from "./liquid";
import { GLSL_STAR } from "./glsl/star";
import { GLSL_STARS } from "./glsl/stars";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uResolution;
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  uniform vec2 uSunPos;     // screen position, y up
  uniform float uSunHeight; // 0 horizon … 1 noon, < 0 set
  uniform float uHorizonY;  // screen-y of the horizon

  ${GLSL_COMMON}
  ${GLSL_CLOUDS}
  ${GLSL_STAR}
  ${GLSL_STARS}
  ${GLSL_GLASS}

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // Crystal glass (Opening): everything below is looked up through it.
    vec2 uv = vUv;
    Glass G = Glass(vec2(0.0), 0.0, 0.0, 0.0, 0.0);
    if (uGlass > 0.001) {
      G = glassAt(vUv, aspect, uSunPos);
      uv = vUv + G.offset;
    }

    // Sky gradient measured from the horizon line.
    float s = (uv.y - uHorizonY) / max(1.0 - uHorizonY, 0.05);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.55, s));
    col = mix(col, uZenith, smoothstep(0.45, 1.0, s));

    // Sun (calm on purpose, ref 1).
    vec2 d = (uv - uSunPos) * vec2(aspect, 1.0);
    float dist = length(d);
    float low = 1.0 - clamp(uSunHeight, 0.0, 1.0);
    float visible = smoothstep(-0.25, 0.02, uSunHeight);
    float glow = exp(-dist * mix(7.0, 4.5, low)) * mix(0.16, 0.32, low);
    float wash = exp(-pow(max(s, 0.0) / 0.28, 2.0)) * low * low * 0.22;
    col += uSun * (glow + wash) * visible;
    float disc = smoothstep(0.026, 0.021, dist) * visible;

    // Night: a field of small twinkling stars (secret page only).
    col += starField(uv, s, uTime);

    // Clouds in front of the sky, sun disc hides behind them.
    float glowAbove;
    vec4 cloud = cloudBank(uv, aspect, uSun, uMid, uHorizon, glowAbove);
    col = mix(col, uSun * 1.1 + 0.05, disc * (1.0 - cloud.a));
    col += vec3(1.0) * glowAbove;
    col = col * (1.0 - cloud.a) + cloud.rgb;

    // Polaris appears as the day ends.
    col += polarisStar(uv, aspect, uTime);

    // Light on the glass: rainbow-edged rims, sun glints, ripple crests, the boom.
    if (uGlass > 0.001) {
      vec3 rainbow = 0.5 + 0.5 * cos(6.2831 * (vUv.x * 1.3 + vUv.y * 0.7 + uGlassTime * 0.04 + vec3(0.0, 0.33, 0.67)));
      col += mix(vec3(1.0), rainbow, 0.5) * G.rim * 0.13;
      col += (uSun + 0.25) * G.glint * 0.2;
      col += vec3(0.9, 0.95, 1.0) * G.crest * 0.16;
      // The front: white-gold light with a rainbow fringe.
      vec3 front = mix(uSun * 0.8 + 0.45, rainbow + 0.3, 0.35);
      col += front * G.ring * 0.75;
      // The whole sky flashes as the boom leaves the sun.
      col += (uSun + 0.2) * (uShock.x >= 0.0 ? exp(-uShock.x * 1.8) : 0.0) * 0.42 * uGlass;
      // The glass body: a cool, slightly frosted tint.
      col = mix(col, col * vec3(0.95, 0.99, 1.04) + 0.012, uGlass * 0.7);
    }

    gl_FragColor = vec4(ditherOut(toSrgb(col), gl_FragCoord.xy), 1.0);
  }
`;

/** Cursor ripples on the Opening glass: a small water grid + the texture the shader reads. */
const RIPPLE_COLS = 96;
const RIPPLE_ROWS = 54;
const BOOM_DELAY = 1.8; // seconds after the Opening glass first draws (after the 1 s canvas fade-in)
const PULSE_EVERY = 6.5;

function makeRipples() {
  const data = new Uint8Array(RIPPLE_COLS * RIPPLE_ROWS).fill(128);
  const texture = new THREE.DataTexture(data, RIPPLE_COLS, RIPPLE_ROWS, THREE.RedFormat, THREE.UnsignedByteType);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { field: new LiquidField(RIPPLE_COLS, RIPPLE_ROWS), data, texture, live: false };
}

export function SkyDome({ reduced = false }: { reduced?: boolean }) {
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const ripples = useMemo(() => makeRipples(), []);
  const boomAt = useRef(-1); // clock time of the big shockwave; -1 = not yet

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uResolution: { value: new THREE.Vector2(1, 1) },
          uZenith: { value: new THREE.Vector3() },
          uMid: { value: new THREE.Vector3() },
          uHorizon: { value: new THREE.Vector3() },
          uSun: { value: new THREE.Vector3() },
          uSunPos: { value: new THREE.Vector2() },
          uSunHeight: { value: 0 },
          uHorizonY: { value: 0 },
          uCloudBase: { value: 0 },
          uCloudHeight: { value: 0.3 },
          uCloudAlpha: { value: 0 },
          uStrips: { value: new Float32Array(MAX_STRIPS) },
          uStripCount: { value: 10 },
          uSlice: { value: 0 },
          uStar: { value: 0 },
          uNight: { value: 0 },
          uStarPos: { value: new THREE.Vector2(STAR_POS.x, STAR_POS.y) },
          uTime: { value: 0 },
          uGlass: { value: 0 },
          uGlassTime: { value: 0 },
          uRipple: { value: ripples.texture },
          uRippleTexel: { value: new THREE.Vector2(1 / RIPPLE_COLS, 1 / RIPPLE_ROWS) },
          uRippleOn: { value: 0 },
          uShock: { value: new THREE.Vector2(-1, -1) },
        },
      }),
    [ripples],
  );

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => ripples.texture.dispose(), [ripples]);

  // The cursor stirs the glass (window events: the canvas itself ignores the pointer).
  useEffect(() => {
    if (reduced) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let last: { x: number; y: number } | null = null;
    const toGrid = (e: PointerEvent) => ({
      x: (e.clientX / window.innerWidth) * RIPPLE_COLS,
      y: (1 - e.clientY / window.innerHeight) * RIPPLE_ROWS,
    });
    const active = () => worldStore.getWorld().glass > 0.05;
    const onMove = (e: PointerEvent) => {
      if (coarse || !active()) {
        last = null;
        return;
      }
      const g = toGrid(e);
      if (last) ripples.field.drag(g.x, g.y, g.x - last.x, g.y - last.y);
      last = g;
      ripples.live = true;
    };
    const onDown = (e: PointerEvent) => {
      if (!active()) return;
      const g = toGrid(e);
      ripples.field.poke(g.x, g.y, 1.6, 3);
      ripples.live = true;
    };
    const onLeave = () => (last = null);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced, ripples]);

  useFrame((state, delta) => {
    const w = worldStore.getWorld();
    const s = sampleSky(w.t);
    const u = material.uniforms;
    u.uResolution.value.set(size.width * dpr, size.height * dpr);
    u.uZenith.value.set(...s.zenith);
    u.uMid.value.set(...s.mid);
    u.uHorizon.value.set(...s.horizon);
    u.uSun.value.set(...s.sun);
    const sun = sunScreen(s.sunX, s.sunY, sunBase(w));
    u.uSunPos.value.set(sun.x, sun.y);
    u.uSunHeight.value = s.sunY;
    u.uHorizonY.value = w.horizon;
    u.uCloudBase.value = w.cloudBase;
    u.uCloudHeight.value = w.cloudHeight;
    u.uCloudAlpha.value = w.cloudAlpha;
    stripOffsets(w.slice, u.uStrips.value as Float32Array);
    u.uSlice.value = w.slice;
    u.uStar.value = w.star;
    u.uNight.value = smoothstep01(0.84, 1.0, w.t);
    u.uStripCount.value = stripCount(size.width / Math.max(size.height, 1));
    u.uTime.value = reduced ? 0 : state.clock.elapsedTime;

    // Opening glass.
    const now = state.clock.elapsedTime;
    u.uGlass.value = w.glass;
    u.uGlassTime.value = reduced ? 0 : now;
    if (reduced || w.glass <= 0.001) {
      u.uShock.value.set(-1, -1);
      u.uRippleOn.value = 0;
      return;
    }
    if (boomAt.current < 0 && w.glass > 0.5) boomAt.current = now + BOOM_DELAY;
    const sinceBoom = boomAt.current < 0 ? -1 : now - boomAt.current;
    const sincePulse = sinceBoom > 4 ? (sinceBoom - 4) % PULSE_EVERY : -1;
    u.uShock.value.set(sinceBoom, sincePulse);

    if (ripples.live) {
      ripples.field.update(Math.min(0.1, delta));
      const f = ripples.field;
      for (let i = 0; i < ripples.data.length; i++) {
        const v = 128 + f.height(i) * 90;
        ripples.data[i] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
      ripples.texture.needsUpdate = true;
      if (f.energy() < 0.02) {
        ripples.live = false;
        ripples.data.fill(128);
      }
    }
    u.uRippleOn.value = ripples.live ? 1 : 0;
  });

  return (
    <mesh frustumCulled={false} material={material} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

function smoothstep01(a: number, b: number, x: number) {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}
