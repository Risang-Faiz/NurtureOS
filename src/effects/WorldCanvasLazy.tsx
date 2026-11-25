"use client";
/**
 * Loads the WebGL sky only in the browser and only after first paint, so the
 * CSS sky shows instantly and three.js never blocks the page. If WebGL is not
 * available the CSS sky simply stays.
 */
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const SkyCanvas = dynamic(() => import("./SkyCanvas"), { ssr: false });

function hasWebGL2() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

export function SkyCanvasLazy() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!hasWebGL2()) return;
    // Wait for the browser to be idle so the first paint stays fast.
    const start = () => setEnabled(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, []);

  return enabled ? <SkyCanvas /> : null;
}
