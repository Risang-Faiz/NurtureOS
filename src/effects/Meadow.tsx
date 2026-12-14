"use client";
/* three.js objects (camera, uniforms) are GPU-side state mutated every frame,
   outside React rendering; that is the intended R3F pattern. */
/* eslint-disable react-hooks/immutability */
/**
 * Meadow — the green hill and the wind-blown grass.
 *
 * How it works:
 * - Ground: a big plane displaced by hill() (rolling sine hills, same formula
 *   as hillHeight() in JS so the camera can stand on it). Lit by the sun
 *   direction, coloured by the time-of-day grass tint, and fogged into the sky's
 *   horizon colour with distance so it melts into the haze.
 * - Grass: ONE instanced draw call. Each blade is a tapered 4-segment strip;
 *   per-blade data (position, turn, height, shade) lives in instance attributes.
 *   The vertex shader sits each blade on the hill, then bends it: a slow
 *   travelling noise field = gusts rolling across the meadow, plus a small
 *   per-blade flutter. Bend grows with height², so roots stay put.
 * - Blades are packed densely near the camera and thin out with distance
 *   (the ground colour fills the gaps). Count scales with screen size.
 * - Blade count by screen width (60k desktop, 28k tablet, 8k phone); on a
 *   slow device AdaptiveQuality can halve it (engine/quality.ts). The `lite`
 *   meadow behind /admin uses 30% of that, with a slower wind.
 * - Hovered project cards (engine/grass-push.ts) bend nearby blades away
 *   from the card on screen; the strength eases in and out.
 * - Wind from the cursor (engine/wind.ts): a fast mouse stroke is a gust;
 *   blades near its centre lean the way it blows (on screen), and it rolls on
 *   and fades. Not in the lite meadow.
 * - Reduced motion: time is frozen, so the grass is still but still leaning.
 * - Experiment nightGrid (docs/experiments.md): past t 0.9 (only the night
 *   page; the home page never goes past 0.84) a faint moonlit wireframe grid
 *   lies on the ground, and blades rooted on its lines catch the same light.
 *   Off with reduced motion.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { sampleSky } from "@/engine/palette";
import { grassPush } from "@/engine/grass-push";
import { CAMERA_Z } from "@/engine/projection";
import { quality } from "@/engine/quality";
import { wind } from "@/engine/wind";
import { experiments } from "@/lib/experiments";
import { worldStore } from "@/engine/world-store";
import { GLSL_COMMON } from "./glsl/common";

/* ── shared uniforms ───────────────────────────────────────────────────── */

function makeUniforms() {
  return {
    uTime: { value: 0 },
    uGrass: { value: new THREE.Vector3() },
    uSun: { value: new THREE.Vector3() },
    uFog: { value: new THREE.Vector3() },
    uSunDir: { value: new THREE.Vector3(0, 1, -1).normalize() },
    uBacklight: { value: 0 },
    uPush: { value: new THREE.Vector3() },
    uPushSize: { value: new THREE.Vector2(0.3, 0.25) },
    uGust: { value: new THREE.Vector4(0, -2, 0, 0) },
    /** Experiment nightGrid: 0 = no grid … 1 = the faint night wireframe. */
    uGrid: { value: 0 },
  };
}
type Uniforms = ReturnType<typeof makeUniforms>;

const FOG = /* glsl */ `
  vec3 applyFog(vec3 col, float dist, vec3 fogCol) {
    float f = 1.0 - exp(-dist * 0.016);
    return mix(col, fogCol, clamp(f, 0.0, 1.0));
  }
`;

/* ── ground ────────────────────────────────────────────────────────────── */

const groundVertex = /* glsl */ `
  ${GLSL_COMMON}
  varying vec3 vWorld;
  varying vec3 vNormal2;
  void main() {
    vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
    w.y = hill(w.xz);
    float e = 0.5;
    float hx = hill(w.xz + vec2(e, 0.0)) - hill(w.xz - vec2(e, 0.0));
    float hz = hill(w.xz + vec2(0.0, e)) - hill(w.xz - vec2(0.0, e));
    vNormal2 = normalize(vec3(-hx, 2.0 * e, -hz));
    vWorld = w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  }
`;

const groundFragment = /* glsl */ `
  precision highp float;
  ${GLSL_COMMON}
  ${FOG}
  uniform vec3 uGrass;
  uniform vec3 uFog;
  uniform vec3 uSunDir;
  uniform float uGrid;
  varying vec3 vWorld;
  varying vec3 vNormal2;
  void main() {
    float n = fbm(vWorld.xz * 0.12);
    vec3 col = uGrass * (0.26 + 0.16 * n);
    float diff = 0.65 + 0.35 * max(dot(vNormal2, uSunDir), 0.0);
    col *= diff;
    float dist = length(vWorld - cameraPosition);
    col = applyFog(col, dist, uFog);
    // Experiment nightGrid: a faint moonlit wireframe on the ground (1.6 m cells).
    if (uGrid > 0.001) {
      vec2 g = vWorld.xz / 1.6;
      vec2 w = abs(fract(g - 0.5) - 0.5) / max(fwidth(g), vec2(1e-4));
      float line = 1.0 - min(min(w.x, w.y), 1.0);
      col += vec3(0.55, 0.68, 1.0) * line * exp(-dist * 0.03) * 0.3 * uGrid;
    }
    gl_FragColor = vec4(ditherOut(toSrgb(col), gl_FragCoord.xy), 1.0);
  }
`;

/* ── grass ─────────────────────────────────────────────────────────────── */

const grassVertex = /* glsl */ `
  ${GLSL_COMMON}
  attribute vec2 aOffset;
  attribute float aAngle;
  attribute float aHeight;
  attribute float aShade;
  uniform float uTime;
  uniform vec3 uPush;      // card bottom-centre in NDC (x, y) + strength (z)
  uniform vec2 uPushSize;  // reach of the push in NDC (half-width, height)
  uniform vec4 uGust;      // cursor gust: centre (NDC xy), direction x (-1…1), strength
  varying vec2 vRoot;      // blade root on the ground (x, z), for the night grid
  varying float vT;
  varying float vShade;
  varying float vDist;
  void main() {
    float t = position.y;
    float width = 0.05 * (1.0 - t * 0.88);
    vec3 p = vec3(position.x * width, t * aHeight, 0.0);
    float c = cos(aAngle);
    float s = sin(aAngle);
    p = vec3(p.x * c, p.y, p.x * s);

    // Wind: gusts travel across the field + a little flutter per blade.
    vec2 wp = aOffset * 0.07 + vec2(uTime * 0.42, uTime * 0.12);
    float gust = vnoise(wp) * 0.8 + vnoise(wp * 2.3 + 4.0) * 0.4;
    float flutter = sin(uTime * 2.3 + aOffset.x * 1.3 + aOffset.y * 0.7) * 0.07;
    float bend = (gust * 0.9 - 0.15 + flutter) * t * t;
    p.x += bend * aHeight * 0.85;
    p.z += bend * aHeight * 0.2;
    p.y -= bend * bend * aHeight * 0.3;

    vec3 root = vec3(aOffset.x, hill(aOffset) - 0.02, aOffset.y);

    // Hovered card: blades around its bottom edge lean away from it, on screen.
    if (uPush.z > 0.001) {
      vec4 rc = projectionMatrix * viewMatrix * vec4(root, 1.0);
      vec2 d = rc.xy / rc.w - uPush.xy;
      float fall = 1.0 - smoothstep(0.55, 1.15, length(d / uPushSize));
      float f = uPush.z * fall * t * t;
      p.x += sign(d.x) * f * aHeight * 1.1;
      p.y -= f * aHeight * 0.35;
    }

    // Cursor gust: blades near its centre lean the way it blows.
    if (uGust.w > 0.001) {
      vec4 gc = projectionMatrix * viewMatrix * vec4(root, 1.0);
      vec2 g = (gc.xy / gc.w - uGust.xy) * vec2(1.0, 1.7);
      float f = uGust.w * exp(-dot(g, g) / 0.07) * t * t;
      p.x += uGust.z * f * aHeight * 1.4;
      p.y -= f * aHeight * 0.3;
    }

    vec3 world = root + p;
    vec4 mv = viewMatrix * vec4(world, 1.0);
    vRoot = root.xz;
    vT = t;
    vShade = aShade;
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const grassFragment = /* glsl */ `
  precision highp float;
  ${GLSL_COMMON}
  ${FOG}
  uniform vec3 uGrass;
  uniform vec3 uSun;
  uniform vec3 uFog;
  uniform float uBacklight;
  uniform float uGrid;
  varying vec2 vRoot;
  varying float vT;
  varying float vShade;
  varying float vDist;
  void main() {
    vec3 root = uGrass * 0.22;
    vec3 tip = uGrass * (0.95 + vShade * 0.35) + uSun * 0.05;
    vec3 col = mix(root, tip, smoothstep(0.0, 1.0, vT));
    col += uSun * pow(vT, 3.0) * uBacklight;     // sun shining through the tips
    col = applyFog(col, vDist, uFog);
    // Experiment nightGrid: blades standing on a grid line catch the moonlight,
    // so the same wireframe reads through the grass.
    if (uGrid > 0.001) {
      vec2 q = abs(fract(vRoot / 1.6 + 0.5) - 0.5) * 1.6;
      float line = 1.0 - smoothstep(0.03, 0.1, min(q.x, q.y));
      col += vec3(0.55, 0.68, 1.0) * line * exp(-vDist * 0.035) * 0.28 * uGrid * (0.35 + 0.65 * vT);
    }
    gl_FragColor = vec4(ditherOut(toSrgb(col), gl_FragCoord.xy), 1.0);
  }
`;

function bladeGeometry(count: number) {
  const SEG = 4;
  const pos: number[] = [];
  for (let i = 0; i < SEG; i++) {
    const y = i / SEG;
    pos.push(-0.5, y, 0, 0.5, y, 0);
  }
  pos.push(0, 1, 0); // tip
  const idx: number[] = [];
  for (let i = 0; i < SEG - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const last = (SEG - 1) * 2;
  idx.push(last, last + 1, SEG * 2);

  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);

  // Seeded random so the meadow looks the same on every visit.
  let seed = 1337;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const offset = new Float32Array(count * 2);
  const angle = new Float32Array(count);
  const height = new Float32Array(count);
  const shade = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const d = 0.4 + Math.pow(rnd(), 1.8) * 48; // dense close, sparse far
    const half = d * 0.8 + 1.5;
    offset[i * 2] = (rnd() * 2 - 1) * half;
    offset[i * 2 + 1] = CAMERA_Z - d;
    angle[i] = rnd() * Math.PI;
    height[i] = 0.25 + rnd() * 0.4 + d * 0.006;
    shade[i] = rnd();
  }
  g.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offset, 2));
  g.setAttribute("aAngle", new THREE.InstancedBufferAttribute(angle, 1));
  g.setAttribute("aHeight", new THREE.InstancedBufferAttribute(height, 1));
  g.setAttribute("aShade", new THREE.InstancedBufferAttribute(shade, 1));
  g.instanceCount = count;
  return g;
}

/** Blades by screen width (phones get the light meadow, ~8k as in the brief). */
function bladeCount(width: number) {
  if (width >= 1200) return 60000;
  if (width >= 768) return 28000;
  return 8000;
}

export function Meadow({ reduced = false, lite = false }: { reduced?: boolean; lite?: boolean }) {
  const width = useThree((s) => s.size.width);
  const count = lite ? Math.round(bladeCount(width) * 0.3) : bladeCount(width);

  const uniforms = useMemo<Uniforms>(() => makeUniforms(), []);
  const grassGeo = useMemo(() => bladeGeometry(count), [count]);
  const materials = useMemo(
    () => ({
      ground: new THREE.ShaderMaterial({ vertexShader: groundVertex, fragmentShader: groundFragment, uniforms }),
      grass: new THREE.ShaderMaterial({
        vertexShader: grassVertex,
        fragmentShader: grassFragment,
        uniforms,
        side: THREE.DoubleSide,
      }),
    }),
    [uniforms],
  );

  useEffect(() => () => grassGeo.dispose(), [grassGeo]);
  useEffect(() => (lite || reduced ? undefined : wind.start()), [lite, reduced]);
  useEffect(
    () => () => {
      materials.ground.dispose();
      materials.grass.dispose();
    },
    [materials],
  );

  useFrame((state, delta) => {
    const w = worldStore.getWorld();
    // Lowest quality level (slow device): draw only half the blades.
    grassGeo.instanceCount = quality.level() === 0 ? Math.floor(count / 2) : count;
    const s = sampleSky(w.t);
    uniforms.uTime.value = reduced ? 0 : state.clock.elapsedTime * (lite ? 0.6 : 1);
    uniforms.uGrass.value.set(...s.grass);
    uniforms.uSun.value.set(...s.sun);
    uniforms.uFog.value.set(...s.horizon);
    // Sun in front of us (we look toward it), left/right from its screen x.
    uniforms.uSunDir.value.set((s.sunX - 0.5) * 2, Math.max(s.sunY, 0.05) * 1.4, -1).normalize();
    uniforms.uBacklight.value = 0.12 * (1 - Math.min(1, Math.max(0, s.sunY)));
    // Experiment nightGrid: only deep night (t > 0.9; the home page never passes 0.84).
    const night = Math.min(1, Math.max(0, (w.t - 0.9) / 0.07));
    uniforms.uGrid.value = experiments.nightGrid && !reduced ? night * night * (3 - 2 * night) : 0;

    // Grass bending around a hovered card (see engine/grass-push.ts).
    const el = grassPush.get();
    const push = uniforms.uPush.value;
    if (el && !reduced) {
      const r = el.getBoundingClientRect();
      push.x = ((r.left + r.width / 2) / window.innerWidth) * 2 - 1;
      push.y = 1 - (r.bottom / window.innerHeight) * 2;
      uniforms.uPushSize.value.set(Math.max(0.15, r.width / window.innerWidth), 0.28);
    }
    const goal = el && !reduced ? 1 : 0;
    push.z += (goal - push.z) * Math.min(1, delta * 6);

    // Cursor gust.
    if (!lite && !reduced) {
      wind.step(Math.min(delta, 0.05));
      const g = wind.get();
      const dir = Math.max(-1, Math.min(1, g.vx * 0.6));
      uniforms.uGust.value.set(g.x, g.y, Math.abs(dir) < 0.25 ? Math.sign(dir || 1) * 0.25 : dir, g.amt);
    }
  });

  return (
    <group>
      <mesh
        material={materials.ground}
        rotation-x={-Math.PI / 2}
        position={[0, 0, CAMERA_Z - 150]}
        frustumCulled={false}
        renderOrder={0}
      >
        <planeGeometry args={[460, 320, 200, 150]} />
      </mesh>
      <mesh geometry={grassGeo} material={materials.grass} frustumCulled={false} renderOrder={1} />
    </group>
  );
}
