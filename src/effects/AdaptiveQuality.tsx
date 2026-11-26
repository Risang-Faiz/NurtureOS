"use client";
/**
 * AdaptiveQuality — keeps the WebGL world smooth on slower devices.
 *
 * How it works: inside the world canvas, every frame's duration is added up
 * in 2-second windows. If a window averages slower than ~42 fps (24 ms per
 * frame), quality steps down one level (engine/quality.ts): first the pixel
 * density drops to 1×, then half the grass blades are skipped (Meadow reads
 * the level). After a step it waits one window before judging again, and the
 * first 3 seconds (shader compile, page load) and hidden tabs are ignored.
 * The average fps of each window is published for the dev panel.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { quality } from "@/engine/quality";

const WINDOW_S = 2;
const SLOW_MS = 24;
const WARMUP_S = 3;

export function AdaptiveQuality() {
  const setDpr = useThree((s) => s.setDpr);
  const acc = useRef({ time: 0, frames: 0, warm: 0, cooldown: false });

  useEffect(
    () =>
      quality.subscribe(() => {
        if (quality.level() < 2) setDpr(1);
      }),
    [setDpr],
  );

  useFrame((_, delta) => {
    const a = acc.current;
    if (document.hidden || delta > 0.5) return; // background tab or a long stall: not representative
    if (a.warm < WARMUP_S) {
      a.warm += delta;
      return;
    }
    a.time += delta;
    a.frames += 1;
    if (a.time < WINDOW_S) return;

    const avgMs = (a.time / a.frames) * 1000;
    quality.reportFps(Math.round(1000 / avgMs));
    if (a.cooldown) a.cooldown = false;
    else if (avgMs > SLOW_MS && quality.level() > 0) {
      quality.stepDown();
      a.cooldown = true;
    }
    a.time = 0;
    a.frames = 0;
  });

  return null;
}
