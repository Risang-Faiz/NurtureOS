/**
 * Music — the Contents record really plays (experiment recordMusic).
 *
 * How it works:
 * - One store for the whole site, outside React, so the music keeps playing
 *   while the visitor moves between pages (the (site) layout stays mounted).
 *   Components read it with useMusic() (status, which track, is the record
 *   on screen) and poll progress() / levels() inside their own frame loops.
 * - An <audio preload="none"> element streams the file: nothing is requested
 *   until the first play, and the song is never decoded whole into memory.
 * - The element is wired into the SAME AudioContext as the ambience
 *   (Ambience.musicBus()): element → low-pass → volume → analyser → speakers.
 *   The low-pass closes toward sunset and night (sky time t from worldStore),
 *   so the record sounds further away as the day ends.
 * - While loading, a short "needle drop" crackle (random clicks on noise,
 *   made live, no file) plays; it fades when the music starts.
 * - Sound is one system: playing turns the site's sound on (onWantSound),
 *   Sound off fades the music out, and while music plays the wind ducks
 *   (Ambience.setDuck). A hidden tab pauses it; coming back resumes it.
 * - Scratch: setRate() changes playbackRate (pitch follows, like a real
 *   record); the caller eases it back to 1.
 * - When a track ends the next one starts; a single track loops.
 */
import { useSyncExternalStore } from "react";
import type { Track } from "@/content/types";
import { worldStore } from "@/engine/world-store";
import type { Ambience } from "./ambience";

export type MusicStatus = "idle" | "loading" | "playing" | "paused";
export type MusicState = {
  status: MusicStatus;
  index: number;
  track: Track | null;
  count: number;
  /** Is the Contents record on screen? (set by RecordIndex) */
  recordVisible: boolean;
};

const MUSIC_VOLUME = 0.8;
/** What the server renders (and the first client render, so hydration matches). */
const INITIAL: MusicState = { status: "idle", index: 0, track: null, count: 0, recordVisible: true };
const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

class Music {
  private state: MusicState = INITIAL;
  private listeners = new Set<() => void>();
  private tracks: Track[] = [];
  private ambience: Ambience | null = null;
  private onWantSound: (() => void) | null = null;

  private audio: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private bins: Uint8Array<ArrayBuffer> | null = null;
  private crackle: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private timer = 0;
  private pauseTimer = 0;
  private resumeOnShow = false;
  private lo = [1, 1, 1, 1];
  private hi = [0, 0, 0, 0];

  // ── store ──────────────────────────────────────────────────────────────
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getState = () => this.state;
  private set(patch: Partial<MusicState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  /** The record list from the content layer (Contents passes it in). */
  setTracks(tracks: Track[]) {
    if (tracks.length === this.tracks.length && tracks.every((t, i) => t.id === this.tracks[i]?.id)) return;
    this.tracks = tracks;
    const index = Math.min(this.state.index, Math.max(0, tracks.length - 1));
    this.set({ count: tracks.length, index, track: tracks[index] ?? null });
  }

  /** SoundToggle hands over the ambience (shared AudioContext) and a way to turn sound on. */
  connect(ambience: Ambience | null, onWantSound: (() => void) | null) {
    if (this.ambience && this.ambience !== ambience) this.teardownAudio();
    this.ambience = ambience;
    this.onWantSound = onWantSound;
  }

  setRecordVisible(v: boolean) {
    if (v !== this.state.recordVisible) this.set({ recordVisible: v });
  }

  // ── transport ──────────────────────────────────────────────────────────
  toggle() {
    if (this.state.status === "playing" || this.state.status === "loading") this.pause();
    else this.play();
  }

  /** Call from a click / key press (browsers need the gesture to start sound). */
  play() {
    const track = this.state.track;
    if (!track || !this.ambience) return;
    this.onWantSound?.(); // one system: playing music turns the sound on
    this.ambience.start();
    if (!this.wire()) return;
    const audio = this.audio!;
    window.clearTimeout(this.pauseTimer);
    if (!audio.src) audio.src = track.src;
    audio.loop = this.tracks.length === 1;
    const ctx = this.ctx!;
    void ctx.resume();
    this.gain!.gain.cancelScheduledValues(ctx.currentTime);
    this.gain!.gain.setTargetAtTime(MUSIC_VOLUME, ctx.currentTime, 0.15);
    if (audio.readyState < 3) {
      this.set({ status: "loading" });
      this.startCrackle();
    }
    audio.play().catch(() => {
      this.stopCrackle();
      this.set({ status: "paused" });
    });
    this.ambience.setDuck(1);
    if (!this.timer) this.timer = window.setInterval(() => this.tick(), 250);
  }

  /** Fades out, then pauses (also used when the visitor turns sound off). */
  pause() {
    const audio = this.audio;
    if (!audio || this.state.status === "idle" || this.state.status === "paused") return;
    this.stopCrackle();
    this.set({ status: "paused" });
    this.ambience?.setDuck(0);
    const ctx = this.ctx;
    if (ctx && this.gain) {
      this.gain.gain.cancelScheduledValues(ctx.currentTime);
      this.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    }
    window.clearTimeout(this.pauseTimer);
    this.pauseTimer = window.setTimeout(() => audio.pause(), 450);
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  /** Scratch: 1 = normal speed. Pitch follows, like a real record. */
  setRate(rate: number) {
    if (this.audio) this.audio.playbackRate = Math.min(2.5, Math.max(0.3, rate));
  }
  rate() {
    return this.audio?.playbackRate ?? 1;
  }

  /** 0…1 through the current track, and the time in seconds. */
  progress(): { at: number; time: number; duration: number } {
    const a = this.audio;
    const duration = a && Number.isFinite(a.duration) && a.duration > 0 ? a.duration : (this.state.track?.durationSec ?? 0);
    const time = a?.currentTime ?? 0;
    return { at: duration ? Math.min(1, time / duration) : 0, time, duration };
  }

  /**
   * Four 0…1 levels (low → high) for the little equalizer; zeros when silent.
   * Each band is scaled between its own recent quietest and loudest moment,
   * so the bars dance for soft and loud records alike.
   */
  levels(out: number[]) {
    const an = this.analyser;
    if (!an || !this.bins || this.state.status !== "playing") {
      out.fill(0);
      return out;
    }
    an.getByteFrequencyData(this.bins);
    const n = this.bins.length;
    const edges = [1, 3, 8, 24, Math.min(n, 80)];
    for (let b = 0; b < 4; b++) {
      let sum = 0;
      for (let i = edges[b]; i < edges[b + 1]; i++) sum += this.bins[i];
      const v = sum / (edges[b + 1] - edges[b]) / 255;
      this.lo[b] = Math.min(v, this.lo[b] + 0.002);
      this.hi[b] = Math.max(v, this.hi[b] - 0.002, this.lo[b] + 0.05);
      out[b] = (v - this.lo[b]) / (this.hi[b] - this.lo[b]);
    }
    return out;
  }

  /** Tab hidden: pause; visible again: carry on if it was playing. */
  setHidden(hidden: boolean) {
    if (hidden) {
      this.resumeOnShow = this.state.status === "playing" || this.state.status === "loading";
      if (this.resumeOnShow) this.pause();
    } else if (this.resumeOnShow) {
      this.resumeOnShow = false;
      this.play();
    }
  }

  // ── audio graph ────────────────────────────────────────────────────────
  private wire(): boolean {
    const bus = this.ambience?.musicBus();
    const ctx = this.ambience?.context();
    if (!bus || !ctx) return false;
    if (this.ctx === ctx && this.audio) return true;
    this.teardownAudio();
    // A media element can only be wired into one context, ever: new element per context.
    const audio = new Audio();
    audio.preload = "none";
    audio.crossOrigin = "anonymous";
    (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = false;
    audio.addEventListener("playing", () => {
      this.stopCrackle();
      this.set({ status: "playing" });
    });
    audio.addEventListener("waiting", () => {
      if (this.state.status === "playing") this.set({ status: "loading" });
    });
    audio.addEventListener("ended", () => this.next());
    const src = ctx.createMediaElementSource(audio);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.Q.value = 0.5;
    lowpass.frequency.value = this.cutoff();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.75;
    src.connect(lowpass).connect(gain).connect(analyser).connect(bus);
    this.audio = audio;
    this.ctx = ctx;
    this.lowpass = lowpass;
    this.gain = gain;
    this.analyser = analyser;
    this.bins = new Uint8Array(analyser.frequencyBinCount);
    return true;
  }

  private teardownAudio() {
    window.clearInterval(this.timer);
    this.timer = 0;
    this.stopCrackle();
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute("src");
    }
    this.audio = null;
    this.ctx = null;
    this.lowpass = this.gain = this.analyser = null;
    this.bins = null;
    if (this.state.status !== "idle") this.set({ status: "idle" });
  }

  private next() {
    if (this.tracks.length < 2 || !this.audio) return;
    const index = (this.state.index + 1) % this.tracks.length;
    this.set({ index, track: this.tracks[index] });
    this.audio.src = this.tracks[index].src;
    this.play();
  }

  /** Bright by day, closing toward sunset, muffled at night. */
  private cutoff() {
    const t = worldStore.getWorld().t;
    return 18000 - 15600 * smooth(0.62, 0.82, t) - 1500 * smooth(0.86, 1, t);
  }

  private tick() {
    const ctx = this.ctx;
    if (!ctx || !this.lowpass) return;
    this.lowpass.frequency.setTargetAtTime(this.cutoff(), ctx.currentTime, 0.5);
  }

  private startCrackle() {
    const ctx = this.ctx;
    const bus = this.ambience?.musicBus();
    if (!ctx || !bus || this.crackle) return;
    const len = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.04; // soft surface hiss
      if (Math.random() < 0.0009) d[i] = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.5); // a pop
    }
    // The needle landing: one low thump at the start.
    for (let i = 0; i < Math.floor(ctx.sampleRate * 0.06); i++) {
      d[i] += Math.sin((2 * Math.PI * 70 * i) / ctx.sampleRate) * Math.exp(-i / (ctx.sampleRate * 0.015)) * 0.6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = 0.1;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 60;
    const gain = ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(hp).connect(gain).connect(bus);
    src.start();
    this.crackle = { src, gain };
  }

  private stopCrackle() {
    const c = this.crackle;
    const ctx = this.ctx;
    if (!c) return;
    this.crackle = null;
    if (ctx) {
      c.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      c.src.stop(ctx.currentTime + 0.6);
    } else c.src.stop();
  }
}

export const music = new Music();

export function useMusic(): MusicState {
  return useSyncExternalStore(music.subscribe, music.getState, () => INITIAL);
}
