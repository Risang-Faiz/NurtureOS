"use client";
/* three.js objects (uniforms) are GPU-side state mutated every frame, outside
   React rendering; that is the intended R3F pattern. */
/**
 * SundialName (prototype) — house-high letters that drop out of the sky, one
 * after the other, and land in the meadow. The sun is behind them, so their
 * shadow falls towards us and sweeps over the grass as the day moves: the
 * word is a sundial.
 *
 * How it works:
 * - The word is drawn once on a 2D canvas (the site's own font) = the mask.
 *   On narrow screens the last word gets its own row, closer to us.
 * - Every letter is its piece of that mask stacked in thin slices, all in one
 *   instanced draw call: it reads as solid 3D type for any word, without
 *   loading a 3D font. The front slice is the shaded face, the others are the
 *   sides, lit where they turn towards the sun.
 * - `world.name` says where the letters belong: 0 up in the sky, 1 standing,
 *   2 back in the ground. The scroll only gives each letter its cue; the fall,
 *   the bounce and the wobble run on their own clock, so it lands with weight
 *   however slowly you scroll. Reduced motion: letters are simply in place.
 * - Shadow and landings are shared with the rest of the world (engine/sundial.ts).
 * - The real <h1> stays in the page for screen readers and as the fallback;
 *   it turns invisible only once the letters are ready (html[data-sundial]).
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { sampleSky } from "@/engine/palette";
import { CAMERA_Z, FOV, hillHeight } from "@/engine/projection";
import { FOOT_COLS, footHeights, sundial, sundialUniforms } from "@/engine/sundial";
import { onWorld, worldStore } from "@/engine/world-store";
import { GLSL_COMMON } from "./glsl/common";

const SLICES = 18;
/** Longer words are cut off here (the shader needs a fixed size). */
const MAX_LETTERS = 24;
const TEX_W = 2048;

/** Metres from the camera to a single row, and to the two rows on narrow screens. */
const distanceFor = (aspect: number) => 22 + 16 * Math.min(1, Math.max(0, (1.3 - aspect) / 0.8));
const NARROW = 0.85;
const TWO_ROWS = [36, 24];

/** The fall. Metres and seconds. */
const SKY = 19;
const GRAVITY = 42;
const PUSH_OFF = -7;
const BOUNCE = 0.2;
const MIN_GAP = 0.075; // between two letters, also when the page jumps

const vertex = /* glsl */ `
  attribute float aSlice; // 0 back … 1 front
  attribute vec3 aLetter; // left and right edge in the mask, number
  attribute float aRow;
  uniform vec4 uNameRow[2];
  uniform vec2 uNameBand[2];
  uniform float uFoot[${MAX_LETTERS}];
  uniform float uLean[${MAX_LETTERS}];
  varying vec2 vUv;
  varying float vSlice;
  varying float vDist;
  varying float vUp;
  void main() {
    int i = int(aLetter.z + 0.5);
    int r = int(aRow + 0.5);
    vec4 row = uNameRow[r];
    float mid = (aLetter.x + aLetter.y) * 0.5;
    float u = mix(aLetter.x, aLetter.y, uv.x);
    vec2 q = vec2((u - mid) * row.z, uv.y * row.w);
    float c = cos(uLean[i]);
    float s = sin(uLean[i]);
    q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
    vec3 w = vec3(row.x + (mid - 0.5) * row.z + q.x, uFoot[i] + q.y, row.y - (1.0 - aSlice) * row.w * 0.24);
    vUv = vec2(u, mix(uNameBand[r].x, uNameBand[r].y, uv.y));
    vSlice = aSlice;
    vUp = uv.y;
    vec4 mv = viewMatrix * vec4(w, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  ${GLSL_COMMON}
  uniform sampler2D uNameMask;
  uniform vec2 uTexel;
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
    float m = texture2D(uNameMask, vUv).a;
    float e = max(fwidth(m), 0.02);
    float a = smoothstep(0.5 - e, 0.5 + e, m);
    if (a < (vSlice > 0.99 ? 0.02 : 0.5)) discard;
    if (vSlice <= 0.99) a = 1.0;

    vec3 col;
    if (vSlice > 0.99) {
      // The face looks at us, away from the sun: open shade, sky above, grass below.
      vec3 shade = mix(uFog, uSky, 0.35) * 0.5 + 0.44;
      col = mix(shade * 0.72 + uGrass * 0.2, shade * 1.12, smoothstep(0.0, 0.55, vUp));
    } else {
      // The sides: which way does this edge turn?
      vec2 px = uTexel * 12.0;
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

type Letter = { row: number; u0: number; u1: number };
type Mask = {
  texture: THREE.Texture;
  height: number;
  /** Width / height of one row. */
  ratio: number;
  /** Bottom and top of each row in the mask. */
  bands: [number, number][];
  letters: Letter[];
};

/** Draw the rows under each other; each baseline is the bottom of its band. */
async function drawMask(rows: string[]): Promise<Mask> {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-instrument-sans") || "sans-serif";
  const font = (px: number) => `700 ${px}px ${family}`;
  await document.fonts.load(font(300), rows.join(" ")).catch(() => undefined);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const pad = 24;
  const gap = 64; // keeps blurred lookups from reaching the other row
  const setup = (px: number) => {
    ctx.font = font(px);
    ctx.letterSpacing = `${(-0.02 * px).toFixed(1)}px`;
  };
  setup(300);
  const px = (300 * (TEX_W - pad * 2)) / Math.max(...rows.map((r) => ctx.measureText(r).width));
  setup(px);
  const rowH = Math.ceil(Math.max(...rows.map((r) => ctx.measureText(r).actualBoundingBoxAscent)) + pad);
  canvas.width = TEX_W;
  canvas.height = rowH * rows.length + gap * (rows.length - 1);
  setup(px); // resizing the canvas resets its state
  ctx.fillStyle = "#fff";

  const letters: Letter[] = [];
  const bands = rows.map((row, r): [number, number] => {
    const base = rowH + r * (rowH + gap);
    // Clip, so round letters that dip under the line don't show up in the next row.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, base - rowH, TEX_W, rowH);
    ctx.clip();
    ctx.fillText(row, pad, base);
    ctx.restore();
    const edge = (i: number) => (pad + ctx.measureText(row.slice(0, i)).width) / TEX_W;
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== " " && letters.length < MAX_LETTERS)
        letters.push({ row: r, u0: i === 0 ? 0 : edge(i), u1: i === row.length - 1 ? Math.min(1, edge(i + 1) + 0.01) : edge(i + 1) });
    }
    return [1 - base / canvas.height, 1 - (base - rowH) / canvas.height];
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return { texture, height: canvas.height, ratio: TEX_W / rowH, bands, letters };
}

function letterGeometry(letters: Letter[]) {
  const plane = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = plane.index;
  g.setAttribute("position", plane.getAttribute("position"));
  g.setAttribute("uv", plane.getAttribute("uv"));
  const slice: number[] = [];
  const letter: number[] = [];
  const row: number[] = [];
  // Sides front to back (hidden ones are skipped by the depth test); the faces
  // last, so their soft edge blends over the sides and not over the grass.
  for (let k = 1; k <= SLICES; k++) {
    const s = k === SLICES ? 1 : 1 - k / (SLICES - 1);
    letters.forEach((l, i) => {
      slice.push(s);
      letter.push(l.u0, l.u1, i);
      row.push(l.row);
    });
  }
  g.setAttribute("aSlice", new THREE.InstancedBufferAttribute(new Float32Array(slice), 1));
  g.setAttribute("aLetter", new THREE.InstancedBufferAttribute(new Float32Array(letter), 3));
  g.setAttribute("aRow", new THREE.InstancedBufferAttribute(new Float32Array(row), 1));
  g.instanceCount = slice.length;
  return g;
}

type Goal = "sky" | "stand" | "sunk";
/** y = metres above its place in the grass; lean = tilt in radians. */
type Body = { y: number; v: number; lean: number; leanV: number; goal: Goal };

/** Below this we are inside the white cloud, so letters can go back up unseen. */
const HIDDEN = 0.02;

/**
 * Left to right: where does letter `f` (0…1) belong? Once it has its cue it comes
 * down and stays down: scrolling back a little must never pull it up again. It only
 * returns to the sky when the clouds hide it.
 */
function goalFor(name: number, f: number, now: Goal | undefined): Goal {
  if (name > 1.12 + f * 0.55) return "sunk";
  if (name <= HIDDEN) return "sky";
  return name > 0.3 + f * 0.42 || (now && now !== "sky") ? "stand" : "sky";
}

/** One step of one letter. Returns the speed it hit the ground with, or 0. */
function move(b: Body, sunk: number, dt: number): number {
  let hit = 0;
  if (b.goal === "sky") {
    b.y = SKY;
    b.v = 0;
  } else if (b.y > 0 || b.v > 0) {
    b.v -= GRAVITY * dt;
    b.y += b.v * dt;
    if (b.y <= 0 && b.goal === "stand") {
      b.y = 0;
      if (b.v < -4) {
        hit = -b.v;
        b.v *= -BOUNCE;
        b.leanV += b.lean * -14 + (b.lean > 0 ? -0.5 : 0.5);
      } else b.v = 0;
    }
  } else {
    b.v = 0;
    const to = b.goal === "stand" ? 0 : sunk;
    b.y += (to - b.y) * (1 - Math.exp(-dt * (b.goal === "stand" ? 9 : 5)));
    if (Math.abs(to - b.y) < 0.004) b.y = to;
  }
  // The wobble: a stiff, damped spring back to upright, only once it touches the ground.
  if (b.y < 0.6) {
    b.leanV += (-b.lean * 260 - b.leanV * 11) * dt;
    b.lean += b.leanV * dt;
  }
  return hit;
}

export function SundialName({ reduced = false }: { reduced?: boolean }) {
  const text = useSyncExternalStore(sundial.subscribe, sundial.getText, () => "");
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const invalidate = useThree((s) => s.invalidate);
  const [mask, setMask] = useState<Mask | null>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const bodies = useRef<Body[]>([]);
  const sinceCue = useRef(0);

  const narrow = aspect < NARROW;
  const cut = text.lastIndexOf(" ");
  const twoRows = narrow && cut > 0;

  const geometry = useMemo(() => (mask ? letterGeometry(mask.letters) : null), [mask]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uNameMask: sundialUniforms.uNameMask,
          uNameRow: sundialUniforms.uNameRow,
          uNameBand: sundialUniforms.uNameBand,
          uFoot: { value: new Float32Array(MAX_LETTERS) },
          uLean: { value: new Float32Array(MAX_LETTERS) },
          uTexel: { value: new THREE.Vector2(1, 1) },
          uSky: { value: new THREE.Vector3() },
          uFog: { value: new THREE.Vector3() },
          uSun: { value: new THREE.Vector3() },
          uGrass: { value: new THREE.Vector3() },
          uSunDir: { value: new THREE.Vector3(0, 1, -1) },
        },
      }),
    [],
  );
  useEffect(() => () => geometry?.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    if (!text) return;
    let dropped = false;
    let made: Mask | null = null;
    drawMask(twoRows ? [text.slice(0, cut), text.slice(cut + 1)] : [text]).then((m) => {
      if (dropped) return m.texture.dispose();
      made = m;
      bodies.current = []; // put in place, without a fall, on the next frame
      sundialUniforms.uNameMask.value = m.texture;
      document.documentElement.setAttribute("data-sundial", "");
      setMask(m);
      invalidate();
    });
    return () => {
      dropped = true;
      document.documentElement.removeAttribute("data-sundial");
      sundialUniforms.uNameRow.value.forEach((r) => r.setZ(0));
      setMask(null);
      made?.texture.dispose();
    };
  }, [text, twoRows, cut, invalidate]);

  useFrame((_, delta) => {
    if (!mask) return;
    const w = worldStore.getWorld();
    const s = sampleSky(w.t);
    const u = material.uniforms;
    const dt = Math.min(delta, 0.05);
    const { letters, bands } = mask;

    // Where the rows stand. A closer row is smaller, so both look the same size.
    const far = bands.length > 1 ? TWO_ROWS[0] : distanceFor(aspect);
    const visible = 2 * far * Math.tan(((FOV / 2) * Math.PI) / 180) * aspect;
    const width = Math.min(visible * 0.86, 6 * mask.ratio, 22);
    const rows = sundialUniforms.uNameRow.value;
    bands.forEach((band, r) => {
      const d = r === 0 ? far : TWO_ROWS[1];
      const wide = (width * d) / far;
      rows[r].set(0, CAMERA_Z - d, wide, wide / mask.ratio);
      sundialUniforms.uNameBand.value[r].set(band[0], band[1]);
    });
    if (bands.length < 2) rows[1].setZ(0);

    // Cues and falls.
    const fresh = bodies.current.length !== letters.length;
    sinceCue.current += dt;
    let shown = false;
    const foot = u.uFoot.value as Float32Array;
    const lean = u.uLean.value as Float32Array;
    footHeights.fill(1e4);
    letters.forEach((l, i) => {
      const row = rows[l.row];
      const sunk = -row.w * 1.15;
      const x = row.x + ((l.u0 + l.u1) / 2 - 0.5) * row.z;
      const ground = hillHeight(x, row.y) - 0.12;
      let b = bodies.current[i];
      const goal = goalFor(w.name, letters.length > 1 ? i / (letters.length - 1) : 0, fresh ? undefined : b?.goal);
      if (!b || fresh || reduced) {
        b = { y: goal === "sky" ? SKY : goal === "stand" ? 0 : sunk, v: 0, lean: 0, leanV: 0, goal };
        bodies.current[i] = b;
      } else if (goal !== b.goal && (sinceCue.current >= MIN_GAP || goal !== "stand" || b.y < 0)) {
        // Jumps past the whole chapter: go straight there, out of sight.
        if (goal === "sunk" && b.y === SKY) b.y = sunk;
        if (goal === "stand" && b.y === SKY) {
          b.v = PUSH_OFF;
          b.lean = (i % 2 ? 1 : -1) * (0.1 + ((i * 7) % 5) * 0.025);
          b.leanV = 0;
          sinceCue.current = 0;
        }
        b.goal = goal;
      }
      const hit = reduced ? 0 : move(b, sunk, dt);
      if (hit)
        sundial.thud({ x, y: ground + 0.12, z: row.y, width: (l.u1 - l.u0) * row.z, strength: Math.min(1, hit / 34) });
      foot[i] = ground + b.y;
      lean[i] = b.lean;
      if (b.y < SKY && b.y > sunk) shown = true;
      const c0 = Math.floor(l.u0 * FOOT_COLS);
      const c1 = Math.min(FOOT_COLS, Math.ceil(l.u1 * FOOT_COLS));
      footHeights.fill(foot[i], l.row * FOOT_COLS + c0, l.row * FOOT_COLS + c1);
    });
    sundial.step(dt);
    sundialUniforms.uNameFoot.value.needsUpdate = true;
    if (!shown) rows.forEach((r) => r.setZ(0)); // no shadow lookups while nothing stands there
    if (mesh.current) mesh.current.visible = shown;

    u.uTexel.value.set(1 / TEX_W, 1 / mask.height);
    u.uSky.value.set(...s.mid);
    u.uFog.value.set(...s.horizon);
    u.uSun.value.set(...s.sun);
    u.uGrass.value.set(...s.grass);
    u.uSunDir.value.set((s.sunX - 0.5) * 2, Math.max(s.sunY, 0.05) * 1.4, -1).normalize();
  });

  return geometry ? (
    <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />
  ) : null;
}

/** Placed by the Hero: tells the world which word to put up, and the page when its text should make way for the fall. */
export function SundialText({ text }: { text: string }) {
  useEffect(() => {
    const root = document.documentElement;
    sundial.setText(text);
    const off = onWorld((w) => {
      root.toggleAttribute("data-landed", w.name > 0.7);
      root.toggleAttribute("data-falling", w.dive > 0.12);
    });
    return () => {
      off();
      root.removeAttribute("data-landed");
      root.removeAttribute("data-falling");
      sundial.setText("");
    };
  }, [text]);
  return null;
}
