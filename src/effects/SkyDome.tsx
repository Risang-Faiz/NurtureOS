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
 * - Opening: the clear sky behaves like a pond (ref 13 motion, glsl/ripple.ts).
 *   Only a held press touches the water (a plain cursor passing over leaves
 *   it calm): holding charges a lens, dragging while holding leaves soft rings
 *   along the path, and letting go bursts into a splash, bigger the longer
 *   it was held. Every ring is a
 *   formula in the shader (sharp, time-based, frame-rate independent); this
 *   file only keeps the list of live splashes. Off from Hello on (`ripple`).
 * - Final colour gets a 4×4 Bayer dither: no banding, and a faint pixel grain.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { sampleSky } from "@/engine/palette";
import { MAX_STRIPS, STAR_POS, stripCount, stripOffsets, sunBase, sunScreen } from "@/engine/projection";
import { worldStore } from "@/engine/world-store";
import { GLSL_CLOUDS } from "./glsl/clouds";
import { GLSL_COMMON } from "./glsl/common";
import { GLSL_RIPPLE, SPLASH_SLOTS } from "./glsl/ripple";
import { chargeLevel } from "./liquid";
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
  ${GLSL_RIPPLE}

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // Cursor ripples (Opening): the sky is looked up through moving water.
    vec2 uv = vUv;
    float crest = 0.0;
    float lensLight = 0.0;
    float shade = 0.0;
    if (uRippleAmt > 0.001) {
      uv += rippleAt(vUv, aspect, crest, shade);
      uv += pressLens(vUv, aspect, lensLight);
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

    // Ripple crests catch a soft light.
    col += vec3(0.9, 0.95, 1.0) * crest * 0.18;
    col *= 1.0 + shade;
    col += (uSun * 0.6 + 0.5) * lensLight;

    gl_FragColor = vec4(ditherOut(toSrgb(col), gl_FragCoord.xy), 1.0);
  }
`;

/** Splashes on the Opening sky: slots 0-3 big (releases), 4-13 small (the trail of a held drag). */
const BIG_SLOTS = 4;
const TRAIL_EVERY_PX = 70; // a held drag drops a small ring every this many pixels it travels
const TRAIL_MIN_GAP = 0.08; // …but at most one every 80 ms

function makeRipples() {
  return {
    /** vec4 per slot: x, y (screen uv), start time (s), strength (0 = empty). */
    slots: new Float32Array(SPLASH_SLOTS * 4),
    nextBig: 0,
    nextSmall: 0,
    /** Splashes waiting for the frame loop to stamp them with the clock. */
    queue: [] as { x: number; y: number; s: number; big: boolean }[],
    /** A press being held: where (uv), and since when (performance.now()). */
    press: null as { x: number; y: number; since: number } | null,
  };
}

export function SkyDome({ reduced = false }: { reduced?: boolean }) {
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const ripples = useMemo(() => makeRipples(), []);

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
          uRippleAmt: { value: 0 },
          uRippleNow: { value: 0 },
          uSplash: { value: Array.from({ length: SPLASH_SLOTS }, () => new THREE.Vector4(0, 0, 0, 0)) },
          uPress: { value: new THREE.Vector3(0, 0, -1) },
        },
      }),
    [],
  );

  useEffect(() => () => material.dispose(), [material]);

  // The cursor stirs the sky (window events: the canvas itself ignores the pointer).
  useEffect(() => {
    if (reduced) return;
    const toUv = (e: PointerEvent) => ({ x: e.clientX / window.innerWidth, y: 1 - e.clientY / window.innerHeight });
    const active = () => worldStore.getWorld().ripple > 0.05;
    let travelled = 0;
    let lastX = -1;
    let lastY = -1;
    let lastDrop = 0;
    const onMove = (e: PointerEvent) => {
      const p = toUv(e);
      if (ripples.press) {
        ripples.press.x = p.x; // the charging lens follows the pointer
        ripples.press.y = p.y;
      }
      if (lastX >= 0) travelled += Math.hypot(e.clientX - lastX, e.clientY - lastY);
      lastX = e.clientX;
      lastY = e.clientY;
      // Only a held press leaves a trail; a passing cursor leaves the water calm.
      if (!ripples.press || !active()) return;
      const now = performance.now() / 1000;
      if (travelled >= TRAIL_EVERY_PX && now - lastDrop >= TRAIL_MIN_GAP) {
        // Faster strokes leave slightly stronger rings.
        const s = Math.min(0.3, 0.12 + travelled / 1000);
        ripples.queue.push({ x: p.x, y: p.y, s, big: false });
        travelled = 0;
        lastDrop = now;
      }
    };
    // Press and hold to charge; let go for the splash (bigger the longer you held).
    const onDown = (e: PointerEvent) => {
      if (!active() || (e.pointerType === "mouse" && e.button !== 0)) return;
      const p = toUv(e);
      ripples.press = { x: p.x, y: p.y, since: performance.now() };
      travelled = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      const p = ripples.press;
      if (!p) return;
      ripples.press = null;
      ripples.queue.push({ x: p.x, y: p.y, s: 0.5 + chargeLevel(p.since) * 1.6, big: true });
    };
    // A touch that turns into a scroll is cancelled: drop the press, no splash.
    const onCancel = () => {
      ripples.press = null;
    };
    const onLeave = () => {
      lastX = -1;
      travelled = 0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onCancel, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced, ripples]);

  useFrame((state) => {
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

    // Opening water.
    const now = state.clock.elapsedTime;
    u.uRippleAmt.value = w.ripple;
    u.uRippleNow.value = now;
    if (reduced || w.ripple <= 0.001) {
      u.uPress.value.z = -1;
      ripples.queue.length = 0;
      return;
    }
    // New splashes take the next slot of their kind (the oldest gets replaced).
    for (const q of ripples.queue) {
      const slot = q.big ? ripples.nextBig : BIG_SLOTS + ripples.nextSmall;
      if (q.big) ripples.nextBig = (ripples.nextBig + 1) % BIG_SLOTS;
      else ripples.nextSmall = (ripples.nextSmall + 1) % (SPLASH_SLOTS - BIG_SLOTS);
      (u.uSplash.value as THREE.Vector4[])[slot].set(q.x, q.y, now, q.s);
    }
    ripples.queue.length = 0;

    const press = ripples.press;
    if (press) u.uPress.value.set(press.x, press.y, chargeLevel(press.since));
    else u.uPress.value.z = -1;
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
