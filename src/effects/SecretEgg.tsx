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
 * - The hint: in the sky between 04 Work and 05 Thanks (world time t about
 *   0.72-0.79) a small hand-drawn note appears next to the sun with an arrow
 *   pointing at it ("press the sun 7×"). It follows the sun every frame (a
 *   GSAP ticker, cheap: one projection + one transform), sits below the sun
 *   or above it when the sun is low, and counts the clicks ("3 / 7"). Screen
 *   readers get the typing route instead.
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
const IGNORE = "a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.glass,.glass-thick,[data-no-egg]";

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

/** 0…1: how much of the hint shows at world time t (the gap between Work and Thanks). */
function hintAmount(t: number) {
  const up = Math.min(1, Math.max(0, (t - 0.715) / 0.03));
  const down = Math.min(1, Math.max(0, (0.792 - t) / 0.02));
  return Math.min(up, down);
}

export function SecretEgg({ path }: { path: string }) {
  const { go } = usePageTransition();
  const ringRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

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
        { scale: 1.6 + n * 0.35, opacity: 0, duration: 0.9 + n * 0.05, ease: "soft" },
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
      const label = labelRef.current;
      if (label) {
        label.textContent = copy.secretHint.count(clicks, CLICKS);
        window.clearTimeout(resetLabel);
        resetLabel = window.setTimeout(() => (label.textContent = copy.secretHint.text), GAP_MS);
      }
      if (clicks >= CLICKS) leave();
    };

    // The hint follows the sun while the sky is between Work and Thanks.
    let resetLabel = 0;
    let shown = -1;
    const tick = () => {
      const hint = hintRef.current;
      if (!hint) return;
      const k = gone ? 0 : hintAmount(worldStore.getWorld().t);
      const sun = k > 0.001 ? sunOnScreen() : null;
      const o = sun ? Math.round(k * 100) / 100 : 0;
      if (o !== shown) {
        shown = o;
        hint.style.opacity = String(o);
        hint.toggleAttribute("data-shown", o > 0.5);
      }
      if (!sun) return;
      const below = sun.y < window.innerHeight * 0.55;
      hint.dataset.side = below ? "below" : "above";
      hint.style.transform = `translate(${sun.x}px, ${sun.y + (below ? 58 : -58)}px) translate(-50%, ${below ? 0 : -100}%)`;
    };
    gsap.ticker.add(tick);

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
      gsap.ticker.remove(tick);
      window.clearTimeout(resetLabel);
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("keydown", onKey);
      root.removeAttribute("data-sun-hover");
    };
  }, [go, path]);

  return (
    <>
      <span
        ref={ringRef}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[5] size-24 rounded-full border-2 border-white/80 opacity-0 shadow-[0_0_24px_rgb(255_255_255/0.6)]"
      />
      {/* The hint: an arrow towards the sun + a short note (ref 14 tone). */}
      <div
        ref={hintRef}
        style={{ opacity: 0 }}
        className="group pointer-events-none fixed top-0 left-0 z-[5] flex flex-col items-center gap-1 text-[var(--on-sky)] data-[side=above]:flex-col-reverse"
      >
        <svg
          aria-hidden
          viewBox="0 0 40 50"
          className="h-11 w-9 drop-shadow-[0_1px_6px_rgb(51_64_127/0.45)] group-data-[side=above]:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {["M22 46 C13 36 27 24 19 7", "M11 14 C14 11 16 9 19 5 C22 9 24 11 28 13"].map((d, i) => (
            <path
              key={d}
              d={d}
              pathLength={1}
              style={{ transitionDelay: `${i * 0.35}s` }}
              className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-(--dur-base) ease-out group-data-[shown]:[stroke-dashoffset:0] motion-reduce:[stroke-dashoffset:0] motion-reduce:transition-none"
            />
          ))}
        </svg>
        <span
          ref={labelRef}
          aria-hidden
          className="serif-accent rotate-[-4deg] text-lg whitespace-nowrap drop-shadow-[0_1px_10px_rgb(51_64_127/0.5)] md:text-xl"
        >
          {copy.secretHint.text}
        </span>
        <span className="sr-only">{copy.secretHint.sr}</span>
      </div>
    </>
  );
}
