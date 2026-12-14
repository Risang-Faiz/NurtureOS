/**
 * Ambience — the hill's soft background sound, made live in the browser with
 * the Web Audio API. No audio files, so nothing to license and nothing to
 * download (the brief allows only royalty-free or own audio; this is our own).
 *
 * How it works:
 * - Wind: a few seconds of brown noise loops forever. One copy goes through a
 *   low-pass filter (the low rumble); another through a band-pass whose
 *   loudness and pitch drift on very slow oscillators, so it swells in gusts.
 * - Birds (daytime): a small scheduler ticks 4 times a second and now and then
 *   sings a short phrase: 2–5 quick sine "notes" that sweep in pitch, each
 *   placed somewhere left or right. They thin out at sunset and stop at night.
 * - Crickets (night): short trains of high pulses, only once the sky is
 *   past sunset (the secret night page).
 * - Day vs night comes from the sky engine's time `t` (worldStore), so the
 *   sound follows the scroll like the light does.
 * - Scrolling stirs the air: a "rush" layer of the same wind gets louder and a
 *   little higher the faster the page scrolls, and settles when it stops.
 * - Everything runs through one master volume that fades in and out, and the
 *   audio pauses while the tab is hidden. Browsers only allow sound after the
 *   visitor has clicked or pressed a key, so start() must follow a gesture.
 * - Music (experiment recordMusic, effects/music.ts) shares this AudioContext
 *   through musicBus(), which bypasses the master volume. While a record
 *   plays, setDuck(1) lowers the wind to ~30% and silences birds and crickets.
 */
import { worldStore } from "@/engine/world-store";

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);

const VOLUME = 0.55;

export class Ambience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private windHigh: BiquadFilterNode | null = null;
  private rush: GainNode | null = null;
  private lastScroll = 0;
  private rushLevel = 0;
  private timer = 0;
  private stopTimer = 0;
  private playing = false;
  private duck = 0;
  private bus: GainNode | null = null;

  private build() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return false;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Brown noise, 4 s, looped.
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    // Smooth the loop seam.
    const fade = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      data[len - fade + i] = data[len - fade + i] * (1 - k) + data[i] * k;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const low = ctx.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 380;
    const lowGain = ctx.createGain();
    lowGain.gain.value = 0.32;
    noise.connect(low).connect(lowGain).connect(master);

    const high = ctx.createBiquadFilter();
    high.type = "bandpass";
    high.frequency.value = 900;
    high.Q.value = 0.7;
    const highGain = ctx.createGain();
    highGain.gain.value = 0.12;
    noise.connect(high).connect(highGain).connect(master);
    // Rush: the same airy band, louder while the page scrolls fast (see tick).
    const rush = ctx.createGain();
    rush.gain.value = 0;
    high.connect(rush).connect(master);

    // Gusts: slow drift of loudness and pitch.
    const gust = ctx.createOscillator();
    gust.frequency.value = 0.07;
    const gustDepth = ctx.createGain();
    gustDepth.gain.value = 0.09;
    gust.connect(gustDepth).connect(highGain.gain);
    const sway = ctx.createOscillator();
    sway.frequency.value = 0.045;
    const swayDepth = ctx.createGain();
    swayDepth.gain.value = 320;
    sway.connect(swayDepth).connect(high.frequency);

    noise.start();
    gust.start();
    sway.start();

    this.ctx = ctx;
    this.master = master;
    this.windHigh = high;
    this.rush = rush;
    this.lastScroll = window.scrollY;
    return true;
  }

  /** Must be called from (or after) a click / key press. */
  start() {
    if (!this.ctx && !this.build()) return;
    const ctx = this.ctx!;
    window.clearTimeout(this.stopTimer);
    this.playing = true;
    void ctx.resume();
    const g = this.master!.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setTargetAtTime(VOLUME * (1 - 0.7 * this.duck), ctx.currentTime, 0.6);
    if (!this.timer) this.timer = window.setInterval(() => this.tick(), 250);
  }

  stop() {
    this.playing = false;
    window.clearInterval(this.timer);
    this.timer = 0;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const g = this.master.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setTargetAtTime(0, ctx.currentTime, 0.25);
    this.stopTimer = window.setTimeout(() => void ctx.suspend(), 1200);
  }

  /** Tab hidden: pause the audio clock; visible again: carry on if playing. */
  setHidden(hidden: boolean) {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else if (this.playing) void this.ctx.resume();
  }

  dispose() {
    this.stop();
    window.clearTimeout(this.stopTimer);
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
    this.bus = null;
  }

  /** The shared AudioContext (built on first use; call from a click / key press). */
  context(): AudioContext | null {
    if (!this.ctx) this.build();
    return this.ctx;
  }

  /** Where music plugs in: straight to the speakers, not through the wind's master volume. */
  musicBus(): GainNode | null {
    const ctx = this.context();
    if (!ctx) return null;
    if (!this.bus) {
      this.bus = ctx.createGain();
      this.bus.connect(ctx.destination);
    }
    return this.bus;
  }

  /** 0 = normal; 1 = a record is playing: wind down to ~30%, no birds or crickets. */
  setDuck(amount: number) {
    this.duck = amount;
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.playing) return;
    this.master.gain.setTargetAtTime(VOLUME * (1 - 0.7 * amount), ctx.currentTime, 0.8);
  }

  private tick() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = worldStore.getWorld().t;
    const day = 1 - smooth(0.68, 0.86, t);
    const night = smooth(0.86, 0.98, t);

    // Scroll speed (px/s over this 250 ms tick) stirs the air.
    const y = window.scrollY;
    const speed = Math.abs(y - this.lastScroll) * 4;
    this.lastScroll = y;
    const goal = Math.min(1, speed / 3500);
    this.rushLevel += (goal - this.rushLevel) * (goal > this.rushLevel ? 0.6 : 0.25);
    this.rush?.gain.setTargetAtTime(this.rushLevel * 0.3, ctx.currentTime, 0.25);

    // The wind gets darker after sunset, and a little higher while rushing.
    this.windHigh?.frequency.setTargetAtTime(900 - 380 * night + 320 * this.rushLevel, ctx.currentTime, 0.6);

    if (this.duck > 0.5) return; // a record is playing: the animals listen too
    if (day > 0 && Math.random() < 0.05 * day) this.bird(day);
    if (night > 0 && Math.random() < 0.22 * night) this.cricket(night);
  }

  private voice(pan: number) {
    const ctx = this.ctx!;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    p.connect(this.master!);
    return p;
  }

  private bird(level: number) {
    const ctx = this.ctx!;
    const out = this.voice(rand(-0.75, 0.75));
    const base = rand(2400, 4300);
    let at = ctx.currentTime + 0.05;
    const notes = Math.floor(rand(2, 6));
    for (let i = 0; i < notes; i++) {
      const dur = rand(0.05, 0.13);
      const osc = ctx.createOscillator();
      osc.type = "sine";
      const f0 = base * rand(0.85, 1.15);
      osc.frequency.setValueAtTime(f0, at);
      osc.frequency.exponentialRampToValueAtTime(f0 * rand(0.65, 1.4), at + dur);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, at);
      env.gain.exponentialRampToValueAtTime(0.035 * level, at + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(env).connect(out);
      osc.start(at);
      osc.stop(at + dur + 0.02);
      at += dur + rand(0.04, 0.12);
    }
    window.setTimeout(() => out.disconnect(), (at - ctx.currentTime + 0.3) * 1000);
  }

  private cricket(level: number) {
    const ctx = this.ctx!;
    const out = this.voice(rand(-0.9, 0.9));
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = rand(4300, 4900);
    const env = ctx.createGain();
    env.gain.value = 0;
    osc.connect(env).connect(out);
    let at = ctx.currentTime + 0.05;
    const start = at;
    const pulses = Math.floor(rand(3, 6));
    for (let i = 0; i < pulses; i++) {
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(0.022 * level, at + 0.006);
      env.gain.linearRampToValueAtTime(0, at + 0.02);
      at += 0.045;
    }
    osc.start(start);
    osc.stop(at + 0.02);
    window.setTimeout(() => out.disconnect(), (at - ctx.currentTime + 0.3) * 1000);
  }
}
