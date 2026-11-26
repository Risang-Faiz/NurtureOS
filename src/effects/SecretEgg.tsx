"use client";
/**
 * SecretEgg — the two ways to find the secret night page from the home page:
 * click the sun 7 times, or type "polaris" anywhere.
 *
 * How it works:
 * - The sun is drawn in WebGL behind the page, so it can't be clicked
 *   directly. Instead one document-level listener asks "was this click on the
 *   sun?": it projects the sun with the same maths the sky shader uses
 *   (sampleSky + sunBase/sunScreen) and checks the distance. Clicks on links,
 *   buttons, form fields or cards never count.
 * - Over the sun the cursor turns into a pointer (html[data-sun-hover]), and
 *   every counted click sends out a soft ring from the sun that grows a little
 *   with each click, so a curious visitor feels something is there.
 *   Clicks must come within 1.6 s of each other.
 * - Typing: the last 7 letters typed (outside form fields) are compared with
 *   "polaris". This is also the keyboard-only way in.
 * - Either way the page leaves through the cloud-slice transition.
 * - Reduced motion: no ring animation; both triggers still work.
 */
import { useEffect, useRef } from "react";
import { copy } from "@/content/copy";
import { gsap } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { sampleSky } from "@/engine/palette";
import { sunBase, sunScreen } from "@/engine/projection";
import { worldStore } from "@/engine/world-store";
import { usePageTransition } from "./CloudSliceTransition";

const CLICKS = 7;
const WORD = "polaris";
const GAP_MS = 1600;
const HIT_PX = 46;
const IGNORE = "a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.frost-card,[data-no-egg]";

function sunOnScreen() {
  const w = worldStore.getWorld();
  const s = sampleSky(w.t);
  if (s.sunY < -0.02) return null; // below the horizon
  const p = sunScreen(s.sunX, s.sunY, sunBase(w));
  return { x: p.x * window.innerWidth, y: (1 - p.y) * window.innerHeight };
}

function isEditable(el: EventTarget | null) {
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

export function SecretEgg({ path }: { path: string }) {
  const { go } = usePageTransition();
  const ringRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const href = `/${path}`;
    let clicks = 0;
    let lastClick = 0;
    let typed = "";
    let gone = false;
    const root = document.documentElement;

    const leave = () => {
      if (gone) return;
      gone = true;
      go(href, copy.night.transition);
    };

    const onSun = (e: { clientX: number; clientY: number; target: EventTarget | null }) => {
      if (e.target instanceof Element && e.target.closest(IGNORE)) return null;
      const sun = sunOnScreen();
      if (!sun) return null;
      return Math.hypot(e.clientX - sun.x, e.clientY - sun.y) <= HIT_PX ? sun : null;
    };

    const pulse = (sun: { x: number; y: number }, n: number) => {
      const ring = ringRef.current;
      if (!ring || reduced) return;
      gsap.killTweensOf(ring);
      gsap.set(ring, { x: sun.x, y: sun.y, xPercent: -50, yPercent: -50 });
      gsap.fromTo(
        ring,
        { scale: 0.5, opacity: 0.55 + n * 0.06 },
        { scale: 1.6 + n * 0.35, opacity: 0, duration: 0.9 + n * 0.05, ease: "power2.out" },
      );
    };

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const sun = onSun(e);
      if (!sun) return;
      const now = performance.now();
      clicks = now - lastClick > GAP_MS ? 1 : clicks + 1;
      lastClick = now;
      pulse(sun, clicks);
      if (clicks >= CLICKS) leave();
    };

    let hovering = false;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const over = onSun(e) !== null;
      if (over === hovering) return;
      hovering = over;
      if (over) root.setAttribute("data-sun-hover", "");
      else root.removeAttribute("data-sun-hover");
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditable(e.target)) return;
      if (e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-WORD.length);
      if (typed === WORD) leave();
    };

    document.addEventListener("click", onClick);
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("keydown", onKey);
      root.removeAttribute("data-sun-hover");
    };
  }, [go, path]);

  return (
    <span
      ref={ringRef}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[5] size-24 rounded-full border-2 border-white/80 opacity-0 shadow-[0_0_24px_rgb(255_255_255/0.6)]"
    />
  );
}
