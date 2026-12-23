"use client";
/**
 * Loads the WebGL world only in the browser, never as part of the first paint.
 *
 * - Public pages: right after the page starts, behind the arrival clouds
 *   (effects/Arrival.tsx), and it reports there when the code has arrived.
 * - `lite` (/admin, /login): no clouds there, so it waits for an idle moment.
 *
 * If WebGL2 is missing or the code can't be loaded, the CSS sky simply stays
 * and the clouds don't wait for it.
 */
import { useEffect, useState, type ComponentType } from "react";
import { arrival } from "@/lib/arrival";

type World = ComponentType<{ lite?: boolean }>;

function hasWebGL2() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    // Give the test context back at once; browsers allow only a few.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function WorldCanvasLazy({ lite = false }: { lite?: boolean }) {
  const [World, setWorld] = useState<World | null>(null);

  useEffect(() => {
    const without = () => arrival.done("world", "shaders", "frames");
    if (!hasWebGL2()) {
      without();
      return;
    }
    let gone = false;
    const start = () => {
      import("./WorldCanvas").then((m) => {
        arrival.done("world");
        if (!gone) setWorld(() => m.default);
      }, without);
    };
    let cancel = () => {};
    if (!lite) start();
    else if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = setTimeout(start, 300);
      cancel = () => clearTimeout(id);
    }
    return () => {
      gone = true;
      cancel();
    };
  }, [lite]);

  return World ? <World lite={lite} /> : null;
}
