"use client";
/**
 * WarmUp — gets the WebGL world truly ready before anyone sees it.
 *
 * R3F's onCreated fires before a single shader is compiled or a frame drawn, so
 * it says nothing about being ready. This does the slow work on purpose:
 * 1. Wait until the giant letters exist (their texture needs the font), when
 *    this page has them.
 * 2. Compile every shader without blocking the page (compileAsync), also of
 *    things that are not visible yet, like the clouds we fall through.
 * 3. Draw one frame with everything switched on, so textures and buffers are on
 *    the graphics card too. Without this the first fall would stutter.
 * 4. Start the normal loop (onWarm), then watch the frames: ready (onSteady) is
 *    a few quick ones in a row.
 * Every wait has a limit, so an odd graphics driver can't keep the hill away.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type * as THREE from "three";
import { sundial } from "@/engine/sundial";
import { arrival } from "@/lib/arrival";

const LETTERS_MAX_MS = 1500;
const COMPILE_MAX_MS = 6000;
/** Steady = this many frames in a row, each faster than this. */
const STEADY_FRAMES = 5;
const STEADY_S = 1 / 28;
/** A slow device never gets there; it has at least warmed up by now. */
const ENOUGH_FRAMES = 45;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function lettersReady() {
  const until = performance.now() + LETTERS_MAX_MS;
  const root = document.documentElement;
  while (sundial.getText() && !root.hasAttribute("data-sundial") && performance.now() < until) await sleep(30);
  await sleep(0); // let React put them in the scene
}

export function WarmUp({ warm, still, onWarm, onSteady }: { warm: boolean; still: boolean; onWarm: () => void; onSteady: () => void }) {
  const get = useThree((s) => s.get);
  const frames = useRef({ total: 0, quick: 0, done: false });

  useEffect(() => {
    let gone = false;
    void (async () => {
      await lettersReady();
      if (gone) return;
      const { gl, scene, camera } = get();
      await Promise.race([gl.compileAsync(scene, camera), sleep(COMPILE_MAX_MS)]).catch(() => undefined);
      if (gone) return;

      const hidden: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) hidden.push(o);
      });
      hidden.forEach((o) => (o.visible = true));
      gl.render(scene, camera);
      hidden.forEach((o) => (o.visible = false));

      arrival.done("shaders");
      onWarm();
    })();
    return () => {
      gone = true;
    };
  }, [get, onWarm]);

  // With "demand" (reduced motion, admin) nothing draws by itself: ask for the first frames.
  useEffect(() => {
    if (warm) get().invalidate(3);
  }, [warm, get]);

  // Coming home from another page brings the letters later: compile those in the background too.
  useEffect(() => {
    if (!warm) return;
    return sundial.subscribe(() => {
      if (!sundial.getText()) return;
      void lettersReady()
        .then(() => {
          const { gl, scene, camera } = get();
          return gl.compileAsync(scene, camera);
        })
        .catch(() => undefined);
    });
  }, [warm, get]);

  useFrame((_, delta) => {
    const f = frames.current;
    if (!warm || f.done) return;
    f.total++;
    f.quick = delta < STEADY_S ? f.quick + 1 : 0;
    if (still ? f.total >= 2 : f.quick >= STEADY_FRAMES || f.total >= ENOUGH_FRAMES) {
      f.done = true;
      arrival.done("frames");
      onSteady();
    }
  });

  return null;
}
