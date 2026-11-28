/**
 * LiquidField — the "liquid cursor" (ref 13): the cursor stirs a picture made
 * of pixel cells like a shallow pool, ripples spread, cells are dragged
 * along, then everything settles. Used by DitherPortrait (About portrait and
 * the night picture); motion only, in the site's own colours.
 *
 * How it works (all on the CPU, one small grid, one value per pixel cell):
 * - Height: the classic ripple-tank wave. Each step a cell becomes the
 *   average of its four neighbours ×2 minus its own previous height, times a
 *   damping factor. A poke makes a ring that travels outward and fades.
 * - Flow: a velocity field. Moving the cursor pushes velocity into the cells
 *   under it (in the direction of travel); each step the velocity spreads a
 *   little to the neighbours and decays, so a trail drifts on and calms down.
 * - Resting on the picture keeps a soft swell under the cursor (it "warms"
 *   the water there), which fades once the cursor leaves.
 * - The picture reads `offset(i)` (how far cell i is pushed, in cells) and
 *   `glow(i)` (0…1, how lit it is) to move and brighten each pixel cross.
 * - Fixed 60 Hz steps (frame-rate independent). `energy()` tells the caller
 *   when the water is still, so its animation loop can stop.
 * - Press and hold: the water under the pointer is sucked down into a dip
 *   that deepens and widens the longer you hold (up to CHARGE_FULL_MS); letting
 *   go springs it back up as a splash whose height and width grow with the
 *   charge, so a long press sends out a big wave (`charge`/`release`).
 * - `damping` per field: the Opening sky keeps its waves much longer than the
 *   portrait. The edges soak waves up (a "sponge" border), so long-lived rings
 *   leave the screen instead of bouncing around it.
 * - Light mode (touch screens): only a tap makes a ripple; no trails.
 *
 * Cost: ~4k cells × a few additions per step — far below 1 ms a frame.
 */

const STEP = 1 / 60;
/** How long a press takes to charge fully (ms). */
export const CHARGE_FULL_MS = 2000;
/** 0…1 charge for a press that started at `since` (performance.now()). */
export const chargeLevel = (since: number) => Math.min(1, Math.max(0, (performance.now() - since) / CHARGE_FULL_MS));
const DAMPING = 0.955; // default: how quickly ripples fade (lower = calmer)
const SPONGE = 6; // cells along each edge that soak waves up instead of bouncing them back
const FLOW_DECAY = 0.9; // how quickly drag trails fade
const FLOW_SPREAD = 0.22; // how much drag spreads to neighbours per step
const MAX_SHIFT = 3; // a cell never moves more than this many cells
const MAX_HEIGHT = 2.5; // water height limit, so charged splashes stay big but tame
const clamp = (v: number) => (v > MAX_SHIFT ? MAX_SHIFT : v < -MAX_SHIFT ? -MAX_SHIFT : v);

export class LiquidField {
  readonly cols: number;
  readonly rows: number;
  private h: Float32Array;
  private prev: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private tmpX: Float32Array;
  private tmpY: Float32Array;
  private acc = 0;
  private stir: { x: number; y: number; amp: number; radius: number; pull: number } | null = null;

  private damping: number;
  private edge: Float32Array;

  constructor(cols: number, rows: number, { damping = DAMPING } = {}) {
    this.cols = Math.max(1, cols);
    this.rows = Math.max(1, rows);
    this.damping = damping;
    const n = this.cols * this.rows;
    this.h = new Float32Array(n);
    this.prev = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.tmpX = new Float32Array(n);
    this.tmpY = new Float32Array(n);
    // Per-cell damping: the field's own value inside, fading to strong damping at the edges.
    this.edge = new Float32Array(n);
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const fromEdge = Math.min(x, y, this.cols - 1 - x, this.rows - 1 - y);
        const k = Math.min(1, fromEdge / SPONGE);
        this.edge[y * this.cols + x] = 0.82 + (damping - 0.82) * k;
      }
    }
  }

  /** A drop at grid position (x, y): a ring spreads from here. */
  poke(x: number, y: number, strength = 1, radius = 2.2) {
    this.forDisc(x, y, radius, (i, f) => {
      this.h[i] += strength * f;
    });
  }

  /** The cursor moved by (dx, dy) grid cells while at (x, y). `size` scales the stirred area (1 = default). */
  drag(x: number, y: number, dx: number, dy: number, size = 1) {
    const raw = Math.hypot(dx, dy);
    if (raw < 0.01) return;
    const speed = Math.min(6, raw);
    const k = 0.55 * (speed / raw); // very fast flicks count as 6 cells
    this.forDisc(x, y, 3.2 * size, (i, f) => {
      this.vx[i] += dx * k * f;
      this.vy[i] += dy * k * f;
    });
    // Faster strokes throw bigger rings.
    this.poke(x, y, Math.min(1.6, speed * 0.32), 1.8 * size);
  }

  /** Where the cursor rests (grid units), or null when it has left. */
  setStir(p: { x: number; y: number } | null, amp = 0.55, radius = 3.5, pull = 0.08) {
    this.stir = p ? { x: p.x, y: p.y, amp, radius, pull } : null;
  }

  /** Holding the press at (x, y): the swell grows with the charge (0…1). `scale` widens it. */
  charge(x: number, y: number, level: number, scale = 1) {
    // Suction: a dip that deepens and widens as the charge builds.
    this.setStir({ x, y }, -(0.4 + level * 1.4), (2.0 + level * 5.0) * scale, 0.22);
  }

  /** Letting go: a splash that grows with the charge (0…1); a quick click is a small one. */
  release(x: number, y: number, level: number, scale = 1) {
    this.stir = null;
    this.poke(x, y, 1.6 + level * 2.6, (2.2 + level * 7.5) * scale);
  }

  /** Advance the water by `dt` seconds. */
  update(dt: number) {
    this.acc = Math.min(this.acc + dt, STEP * 4); // never more than 4 steps in a frame
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.step();
    }
  }

  /** How far cell i is pushed, in cells (flow + the slope of the water). */
  offsetX(i: number) {
    const c = i % this.cols;
    const l = c > 0 ? this.h[i - 1] : this.h[i];
    const r = c < this.cols - 1 ? this.h[i + 1] : this.h[i];
    return clamp(this.vx[i] * 1.4 + (r - l) * 1.6);
  }

  offsetY(i: number) {
    const u = i >= this.cols ? this.h[i - this.cols] : this.h[i];
    const d = i + this.cols < this.h.length ? this.h[i + this.cols] : this.h[i];
    return clamp(this.vy[i] * 1.4 + (d - u) * 1.6);
  }

  /** 0…1: how lit cell i is (crests of ripples and fast flow light up). */
  glow(i: number) {
    const g = Math.abs(this.h[i]) * 0.9 + Math.hypot(this.vx[i], this.vy[i]) * 0.25;
    return g > 1 ? 1 : g;
  }

  /** Water height of cell i (0 = flat; rings are roughly -1…1). */
  height(i: number) {
    return this.h[i];
  }

  /** Rough total motion; below ~0.02 the water looks still. */
  energy() {
    let e = 0;
    for (let i = 0; i < this.h.length; i += 3) e += Math.abs(this.h[i]) + Math.abs(this.vx[i]) + Math.abs(this.vy[i]);
    return (e * 3) / Math.sqrt(this.h.length) + (this.stir ? 1 : 0);
  }

  private step() {
    const { cols, rows, h, prev, vx, vy, tmpX, tmpY } = this;

    if (this.stir) {
      // A gentle swell under a resting cursor, kept just below a ring's height.
      const { amp, pull } = this.stir;
      this.forDisc(this.stir.x, this.stir.y, this.stir.radius, (i, f) => {
        h[i] += (amp * f - h[i]) * pull;
      });
    }

    // Ripples: new height from the neighbours, written into `prev`, then swapped.
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const l = x > 0 ? h[i - 1] : 0;
        const r = x < cols - 1 ? h[i + 1] : 0;
        const u = y > 0 ? h[i - cols] : 0;
        const d = y < rows - 1 ? h[i + cols] : 0;
        const v = ((l + r + u + d) * 0.5 - prev[i]) * this.edge[i];
        prev[i] = v > MAX_HEIGHT ? MAX_HEIGHT : v < -MAX_HEIGHT ? -MAX_HEIGHT : v; // a big splash never runs away
      }
    }
    this.h = prev;
    this.prev = h;

    // Flow: spread a little to the neighbours, then fade.
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const ax = ((x > 0 ? vx[i - 1] : 0) + (x < cols - 1 ? vx[i + 1] : 0) + (y > 0 ? vx[i - cols] : 0) + (y < rows - 1 ? vx[i + cols] : 0)) * 0.25;
        const ay = ((x > 0 ? vy[i - 1] : 0) + (x < cols - 1 ? vy[i + 1] : 0) + (y > 0 ? vy[i - cols] : 0) + (y < rows - 1 ? vy[i + cols] : 0)) * 0.25;
        tmpX[i] = (vx[i] + (ax - vx[i]) * FLOW_SPREAD) * FLOW_DECAY;
        tmpY[i] = (vy[i] + (ay - vy[i]) * FLOW_SPREAD) * FLOW_DECAY;
      }
    }
    this.vx = tmpX;
    this.vy = tmpY;
    this.tmpX = vx;
    this.tmpY = vy;
  }

  /** Calls fn(index, falloff 0…1) for every cell within `radius` of (x, y). */
  private forDisc(x: number, y: number, radius: number, fn: (i: number, f: number) => void) {
    const x0 = Math.max(0, Math.floor(x - radius));
    const x1 = Math.min(this.cols - 1, Math.ceil(x + radius));
    const y0 = Math.max(0, Math.floor(y - radius));
    const y1 = Math.min(this.rows - 1, Math.ceil(y + radius));
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const d = Math.hypot(cx - x, cy - y) / radius;
        if (d < 1) fn(cy * this.cols + cx, (1 - d * d) ** 2);
      }
    }
  }
}
