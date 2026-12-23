"use client";
/**
 * SunDrag (prototype) — take hold of the sun and pull it along its arc; the
 * page scrolls to that hour, so the light, the shadows and the chapters all
 * come along. The sun is the scrollbar.
 *
 * How it works: the sun is drawn in WebGL, so a press is matched against its
 * projected position (as in SecretEgg). The pointer's x gives the hour, the
 * hour gives a scroll position (engine/time-scroll.ts), and the page eases
 * there every frame. A press that doesn't move stays a click, so the seven
 * clicks still work. Mouse and pen only: on touch a drag has to stay a scroll.
 * A small note next to the sun says so on the Opening.
 */
import { useEffect, useRef } from "react";
import { copy } from "@/content/copy";
import { sampleSky, timeForSunX } from "@/engine/palette";
import { sunBase, sunScreen } from "@/engine/projection";
import { timeScroll } from "@/engine/time-scroll";
import { onWorld, worldStore } from "@/engine/world-store";
import { gsap } from "@/lib/motion/gsap";
import { useSmoothScroll } from "@/lib/motion/SmoothScroll";

const HIT_PX = 46;
const START_PX = 6;
const IGNORE = "a,button,input,textarea,select,label,[role=button],[contenteditable],.frost-card,[data-no-egg]";

function sunPx() {
  const w = worldStore.getWorld();
  const s = sampleSky(w.t);
  if (s.sunY < -0.02) return null;
  const p = sunScreen(s.sunX, s.sunY, sunBase(w));
  return { x: p.x * window.innerWidth, y: (1 - p.y) * window.innerHeight };
}

export function SunDrag() {
  const { scrollTo } = useSmoothScroll();
  const hint = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    let press: { x: number; grab: number } | null = null;
    let dragging = false;
    let goal = 0;
    let y = 0;

    const overSun = (e: PointerEvent) => {
      if (e.pointerType === "touch") return null;
      if (e.target instanceof Element && e.target.closest(IGNORE)) return null;
      const sun = sunPx();
      return sun && Math.hypot(e.clientX - sun.x, e.clientY - sun.y) <= HIT_PX ? sun : null;
    };
    const tick = () => {
      y += (goal - y) * 0.16;
      scrollTo(y, { immediate: true });
    };
    const stop = () => {
      if (dragging) {
        gsap.ticker.remove(tick);
        scrollTo(goal); // let go mid-swing: glide to where the sun was put
        root.removeAttribute("data-sun-drag");
        // The mouse-up of a drag is not one of the seven clicks.
        const eat = (e: MouseEvent) => e.stopPropagation();
        window.addEventListener("click", eat, { capture: true, once: true });
        window.setTimeout(() => window.removeEventListener("click", eat, true), 0);
      }
      press = null;
      dragging = false;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const sun = overSun(e);
      if (!sun) return;
      e.stopPropagation(); // the Opening water stays calm under the sun
      press = { x: e.clientX, grab: e.clientX - sun.x };
    };
    const onMove = (e: PointerEvent) => {
      if (!press) {
        root.toggleAttribute("data-sun-grab", overSun(e) !== null);
        return;
      }
      if (!dragging) {
        if (Math.abs(e.clientX - press.x) < START_PX) return;
        dragging = true;
        y = window.scrollY;
        goal = y;
        root.setAttribute("data-sun-drag", "");
        gsap.ticker.add(tick);
      }
      const to = timeScroll.scrollFor(timeForSunX((e.clientX - press.grab) / window.innerWidth));
      if (to !== null) goal = to;
    };
    const noSelect = (e: Event) => {
      if (press) e.preventDefault();
    };
    const offWorld = onWorld((w) => {
      const el = hint.current;
      if (!el) return;
      const sun = sunPx();
      el.style.opacity = sun ? String(Math.max(0, 1 - w.t / 0.015)) : "0";
      if (sun) el.style.transform = `translate(${sun.x + 40}px, ${sun.y}px) translateY(-50%)`;
    });

    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    document.addEventListener("selectstart", noSelect);
    return () => {
      stop();
      offWorld();
      root.removeAttribute("data-sun-grab");
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      document.removeEventListener("selectstart", noSelect);
    };
  }, [scrollTo]);

  return (
    <p
      ref={hint}
      aria-hidden
      style={{ opacity: 0 }}
      className="serif-accent pointer-events-none fixed top-0 left-0 z-[5] hidden text-xl whitespace-nowrap text-white drop-shadow-[0_1px_8px_rgb(10_42_143/0.5)] md:pointer-fine:block"
    >
      {copy.opening.sunHint}
    </p>
  );
}
