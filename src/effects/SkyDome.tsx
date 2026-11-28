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
 * - Opening: the cursor sends ripples through the clear sky (ref 13 motion,
 *   glsl/ripple.ts). A LiquidField (same model as the portrait) is uploaded
 *   each frame as a small height texture; its slope bends the sky lookup and
 *   the crests get a soft light. Off from Hello on (world channel `ripple`).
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
import { GLSL_RIPPLE } from "./glsl/ripple";
import { chargeLevel, LiquidField } from "./liquid";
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
    if (uRippleOn > 0.5 && uRippleAmt > 0.001) uv += rippleAt(vUv, crest);
    if (uRippleAmt > 0.001) uv += pressLens(vUv, aspect, lensLight);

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
    col += vec3(0.9, 0.95, 1.0) * crest * 0.16;
    col += (uSun * 0.6 + 0.5) * lensLight;

    gl_FragColor = vec4(ditherOut(toSrgb(col), gl_FragCoord.xy), 1.0);
  }
`;

/** Cursor ripples on the Opening sky: a small water grid + the texture the shader reads. */
// A fine grid (one cell ≈ 8 px on a laptop) so the cursor's ripples stay small.
const RIPPLE_COLS = 160;
const RIPPLE_ROWS = 90;

function makeRipples() {
  const data = new Uint8Array(RIPPLE_COLS * RIPPLE_ROWS).fill(128);
  const texture = new THREE.DataTexture(data, RIPPLE_COLS, RIPPLE_ROWS, THREE.RedFormat, THREE.UnsignedByteType);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return {
    // Slow fade: big rings keep rolling across the sky for several seconds.
    field: new LiquidField(RIPPLE_COLS, RIPPLE_ROWS, { damping: 0.988 }),
    data,
    texture,
    live: false,
    /** A press being held: where, and since when (performance.now()). */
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
          uRipple: { value: ripples.texture },
          uRippleTexel: { value: new THREE.Vector2(1 / RIPPLE_COLS, 1 / RIPPLE_ROWS) },
          uRippleOn: { value: 0 },
          uPress: { value: new THREE.Vector3(0, 0, -1) },
        },
      }),
    [ripples],
  );

  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => ripples.texture.dispose(), [ripples]);

  // The cursor stirs the sky (window events: the canvas itself ignores the pointer).
  useEffect(() => {
    if (reduced) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let last: { x: number; y: number } | null = null;
    const toGrid = (e: PointerEvent) => ({
      x: (e.clientX / window.innerWidth) * RIPPLE_COLS,
      y: (1 - e.clientY / window.innerHeight) * RIPPLE_ROWS,
    });
    const active = () => worldStore.getWorld().ripple > 0.05;
    const onMove = (e: PointerEvent) => {
      const g = toGrid(e);
      if (ripples.press) {
        // Holding: the charging swell follows the pointer.
        ripples.press.x = g.x;
        ripples.press.y = g.y;
      }
      if (coarse || !active()) {
        last = null;
        return;
      }
      if (last) ripples.field.drag(g.x, g.y, g.x - last.x, g.y - last.y, 0.55);
      last = g;
      ripples.live = true;
    };
    // Press and hold to charge; let go for the splash (bigger the longer you held).
    const onDown = (e: PointerEvent) => {
      if (!active() || (e.pointerType === "mouse" && e.button !== 0)) return;
      const g = toGrid(e);
      ripples.press = { x: g.x, y: g.y, since: performance.now() };
      ripples.live = true;
    };
    const onUp = () => {
      const p = ripples.press;
      if (!p) return;
      ripples.press = null;
      ripples.field.release(p.x, p.y, chargeLevel(p.since), 1.8);
      ripples.live = true;
    };
    const onLeave = () => (last = null);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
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

    // Opening cursor ripples.
    u.uRippleAmt.value = w.ripple;
    if (reduced || w.ripple <= 0.001) {
      u.uRippleOn.value = 0;
      u.uPress.value.z = -1;
      return;
    }

    const press = ripples.press;
    if (press) {
      const level = chargeLevel(press.since);
      ripples.field.charge(press.x, press.y, level, 1.8);
      u.uPress.value.set(press.x / RIPPLE_COLS, press.y / RIPPLE_ROWS, level);
    } else {
      u.uPress.value.z = -1;
    }
    if (ripples.live) {
      ripples.field.update(Math.min(0.1, delta));
      const f = ripples.field;
      for (let i = 0; i < ripples.data.length; i++) {
        const v = 128 + f.height(i) * 60; // room for the big charged splash before it clips
        ripples.data[i] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
      ripples.texture.needsUpdate = true;
      if (!ripples.press && f.energy() < 0.01) {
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
