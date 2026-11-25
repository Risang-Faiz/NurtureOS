"use client";
/**
 * SkyCanvas — the WebGL sky behind the whole site (ref 1: deep blue → pale haze).
 *
 * How it works:
 * - One fixed, full-screen R3F canvas with a single triangle-pair "screen quad".
 * - The fragment shader paints a three-stop vertical gradient (zenith → mid →
 *   horizon) and a soft sun: a small disc, a wide glow, and a warm wash along
 *   the horizon that grows as the sun gets low.
 * - A 4×4 ordered (Bayer) dither is added before output. It hides colour
 *   banding and is the first, quiet hint of the "computer-rendered" layer.
 * - Colours come from `sampleSky(time)`; time comes from the time store.
 *   The canvas only re-renders when time or size changes (frameloop "demand"),
 *   so a still page costs ~0 GPU.
 *
 * This canvas will later host clouds, the hill, grass and the Polaris star
 * (one shared WebGL context for the whole world).
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { sampleSky } from "@/engine/palette";
import { timeStore } from "@/engine/time-store";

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
  uniform vec3 uZenith;   // linear RGB
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  uniform vec2 uSunPos;   // x 0..1, y = sun height (0 horizon, 1 high)

  float bayer4(vec2 p) {
    ivec2 i = ivec2(mod(p, 4.0));
    int idx = i.x + i.y * 4;
    int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(m[idx]) + 0.5) / 16.0;
  }

  vec3 toSrgb(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  void main() {
    float y = vUv.y; // 0 bottom, 1 top
    // Gradient: horizon at the bottom, mid band, zenith on top.
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.55, y));
    col = mix(col, uZenith, smoothstep(0.45, 1.0, y));

    // Sun in screen space, aspect-corrected.
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 sunUv = vec2(uSunPos.x, mix(0.12, 0.86, clamp(uSunPos.y, -0.4, 1.0)));
    vec2 d = (vUv - sunUv) * vec2(aspect, 1.0);
    float dist = length(d);
    float low = 1.0 - clamp(uSunPos.y, 0.0, 1.0);          // 1 when sun sits on the horizon
    float visible = smoothstep(-0.25, 0.02, uSunPos.y);     // fades out after sunset

    // Kept calm on purpose (ref 1): a soft halo, not a lens flare.
    float glow = exp(-dist * mix(7.0, 4.5, low)) * mix(0.16, 0.32, low);
    float disc = smoothstep(0.026, 0.021, dist);
    float wash = exp(-pow(y / 0.28, 2.0)) * low * low * 0.22; // warm band along the horizon

    col += uSun * (glow + wash) * visible;
    col = mix(col, uSun * 1.1 + 0.05, disc * visible);

    vec3 srgb = toSrgb(max(col, 0.0));
    srgb += (bayer4(gl_FragCoord.xy) - 0.5) / 255.0 * 1.5;   // anti-banding dither
    gl_FragColor = vec4(srgb, 1.0);
  }
`;

function SkyPlane() {
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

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
        },
      }),
    [],
  );

  useEffect(() => () => material.dispose(), [material]);

  // Re-render only when the time changes.
  useEffect(() => timeStore.subscribe(() => invalidate()), [invalidate]);

  useFrame(() => {
    const s = sampleSky(timeStore.getTime());
    const u = material.uniforms;
    u.uResolution.value.set(size.width * dpr, size.height * dpr);
    u.uZenith.value.set(...s.zenith);
    u.uMid.value.set(...s.mid);
    u.uHorizon.value.set(...s.horizon);
    u.uSun.value.set(...s.sun);
    u.uSunPos.value.set(s.sunX, s.sunY);
  });

  return (
    <mesh frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

export default function SkyCanvas() {
  const [ready, setReady] = useState(false);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 transition-opacity duration-1000 ease-[var(--ease-soft)]"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        frameloop="demand"
        dpr={[1, 1.5]}
        gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
        // The shader outputs final sRGB itself.
        flat
        linear
        onCreated={() => setReady(true)}
      >
        <SkyPlane />
      </Canvas>
    </div>
  );
}
