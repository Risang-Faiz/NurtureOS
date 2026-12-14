/**
 * Makes the PLACEHOLDER record for the Contents turntable (experiment
 * recordMusic): public/music/placeholder-loop.mp3.
 *
 * It is not a real song. It is four soft chords (pads + a little plucked
 * figure on the beat), synthesised here from sine waves, so the file is the
 * owner's own and carries no rights from anyone else. Replace it with the
 * owner's own music (or a royalty-free track licensed for the web) and update
 * the seed list in src/content/seed.ts.
 *
 * The loop is seamless: everything that rings past the end is folded back
 * onto the start. 80 bpm, 32 beats = 24 s, stereo, 44.1 kHz, 128 kbps.
 *
 *   npm run music:placeholder
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { Mp3Encoder } from "@breezystack/lamejs";

const RATE = 44100;
const BPM = 80;
const BEAT = 60 / BPM;
const BEATS = 32;
const LENGTH = BEATS * BEAT; // 24 s
const N = Math.round(LENGTH * RATE);

// Fmaj7 · Am7 · Dm9 · Bbmaj7 — two bars each. MIDI note numbers.
const CHORDS = [
  [53, 57, 60, 64],
  [57, 60, 64, 67],
  [50, 57, 60, 64],
  [46, 53, 57, 62],
];
const BASS = [41, 45, 38, 46];
// A small figure per bar (beat offset, chord tone index, octave up).
const FIGURE = [
  [0, 3, 1],
  [1.5, 2, 1],
  [2.5, 1, 1],
  [3, 2, 1],
];

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const L = new Float32Array(N);
const R = new Float32Array(N);

/** Adds a sound into the circular buffer (wrapping past the end = seamless loop). */
function add(start, dur, pan, fn) {
  const s0 = Math.round(start * RATE);
  const len = Math.round(dur * RATE);
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const v = fn(i / RATE);
    const k = (s0 + i) % N;
    L[k] += v * gl;
    R[k] += v * gr;
  }
}

function pad(note, start, dur, amp, pan) {
  const f = hz(note);
  const attack = 1.4;
  const release = 2.2;
  add(start, dur + release, pan, (t) => {
    const env = t < attack ? (1 - Math.cos((Math.PI * t) / attack)) / 2 : t < dur ? 1 : Math.max(0, 1 - (t - dur) / release) ** 2;
    const wob = 1 + 0.0025 * Math.sin(2 * Math.PI * 0.21 * t + note);
    const p = 2 * Math.PI * f * wob * t;
    return amp * env * (Math.sin(p) + 0.22 * Math.sin(2 * p + 0.3) + 0.06 * Math.sin(3 * p));
  });
}

function pluck(note, start, amp, pan) {
  const f = hz(note);
  add(start, 2.4, pan, (t) => {
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 2.6);
    const p = 2 * Math.PI * f * t;
    return amp * env * (Math.sin(p) + 0.3 * Math.sin(2 * p) * Math.exp(-t * 6));
  });
}

CHORDS.forEach((chord, c) => {
  const start = c * 8 * BEAT;
  const dur = 8 * BEAT;
  chord.forEach((n, i) => pad(n, start, dur, 0.07, -0.5 + i / 3));
  pad(BASS[c] - 12, start, dur, 0.1, 0);
  for (let bar = 0; bar < 2; bar++) {
    for (const [off, idx, oct] of FIGURE) {
      pluck(chord[idx] + 12 * oct, start + (bar * 4 + off) * BEAT, 0.05, bar ? 0.35 : -0.35);
    }
  }
});

// A little soft hiss, like a record that has been played before.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
let lp = 0;
for (let i = 0; i < N; i++) {
  lp += 0.08 * (rnd() - lp);
  L[i] += lp * 0.006;
  R[i] += lp * 0.006;
}

// Gentle low-pass (warmth), then normalise to -3 dBFS.
for (const ch of [L, R]) {
  let y = ch[N - 1];
  for (let i = 0; i < N; i++) ch[i] = y += 0.35 * (ch[i] - y);
}
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const gain = 0.707 / peak;
const toPcm = (ch) => Int16Array.from(ch, (v) => Math.max(-32767, Math.min(32767, Math.round(v * gain * 32767))));
const pl = toPcm(L);
const pr = toPcm(R);

const enc = new Mp3Encoder(2, RATE, 128);
const chunks = [];
for (let i = 0; i < N; i += 1152) {
  const buf = enc.encodeBuffer(pl.subarray(i, i + 1152), pr.subarray(i, i + 1152));
  if (buf.length) chunks.push(Buffer.from(buf));
}
const end = enc.flush();
if (end.length) chunks.push(Buffer.from(end));

mkdirSync("public/music", { recursive: true });
const out = Buffer.concat(chunks);
writeFileSync("public/music/placeholder-loop.mp3", out);
console.log(`public/music/placeholder-loop.mp3  ${LENGTH.toFixed(1)} s  ${(out.length / 1024).toFixed(0)} KB`);
