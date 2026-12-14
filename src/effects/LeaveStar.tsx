"use client";
/**
 * LeaveStar — "leave a star" at the Ending: a visitor hangs one small star in
 * the sunset sky; every star shines later on the secret night page
 * (VisitorStars).
 *
 * How it works:
 * - The button puts the page in "placing" mode (html[data-placing-star] turns
 *   the cursor into a crosshair). The next click in the sky places the star;
 *   a click on the grass asks for a bit higher; Esc or the button cancels.
 * - The click is caught first (capture phase) and stopped, so it never counts
 *   as a sun click for the secret, and never presses anything underneath.
 * - The spot is saved as x = 0…1 across the screen and y = 0…1 down the sky
 *   (0 top, 1 the horizon, from the sky engine), so the night page can hang it
 *   in its own sky whatever the screen size.
 * - The new star twinkles where it was placed, and fades with the sunset star
 *   channel (world.star), so it leaves with the Ending.
 * - Reduced motion: the star just appears, no twinkle.
 */
import { useEffect, useRef, useState, useTransition } from "react";
import { leaveStar } from "@/app/(site)/actions";
import { copy } from "@/content/copy";
import { onWorld, worldStore } from "@/engine/world-store";
import { gsap } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { Sparkle } from "./Sparkle";

type Phase = "idle" | "placing" | "done" | "already" | "error";
const SKIP = "a,button,input,textarea,select,label,[role=button],.glass,.glass-thin";

export function LeaveStar() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [note, setNote] = useState<string | null>(null);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const [pending, start] = useTransition();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const starRef = useRef<HTMLSpanElement>(null);

  // Placing mode: catch the next click in the sky.
  useEffect(() => {
    if (phase !== "placing") return;
    const root = document.documentElement;
    root.setAttribute("data-placing-star", "");
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target && buttonRef.current?.contains(target)) return; // the button itself cancels
      if (target?.closest(SKIP)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const skyBottom = (1 - worldStore.getWorld().horizon) * window.innerHeight;
      if (e.clientY > skyBottom - 8) {
        setNote(copy.ending.star.higher);
        return;
      }
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / skyBottom;
      setSpot({ x: e.clientX, y: e.clientY });
      setNote(null);
      start(async () => {
        try {
          const res = await leaveStar(x, y);
          setPhase("ok" in res ? "done" : res.error === "already" ? "already" : "error");
        } catch {
          setPhase("error");
        }
      });
      setPhase("done");
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPhase("idle");
        setNote(null);
      }
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey);
    return () => {
      root.removeAttribute("data-placing-star");
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  // The placed star: pops in, then fades with the sunset (world.star).
  useEffect(() => {
    const el = starRef.current;
    if (!spot || !el) return;
    if (!prefersReducedMotion()) gsap.fromTo(el, { scale: 0, rotate: -90 }, { scale: 1, rotate: 0, duration: 0.9, ease: "back.out(2.2)" });
    return onWorld((w) => {
      el.style.opacity = String(Math.min(1, Math.max(0, w.star)));
    });
  }, [spot]);

  const label =
    phase === "placing"
      ? copy.ending.star.cancel
      : phase === "done"
        ? copy.ending.star.done
        : phase === "already"
          ? copy.ending.star.already
          : copy.ending.star.leave;
  const status =
    phase === "placing" ? (note ?? copy.ending.star.placing) : phase === "done" ? copy.ending.star.doneNote : phase === "error" ? copy.ending.star.error : null;

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          ref={buttonRef}
          type="button"
          className="btn-soft"
          disabled={pending || phase === "done" || phase === "already"}
          aria-pressed={phase === "placing"}
          onClick={() => {
            setNote(null);
            setPhase((p) => (p === "placing" ? "idle" : "placing"));
          }}
        >
          {label}
        </button>
        <span className="serif-accent text-base text-ink-soft" aria-live="polite">
          {status}
        </span>
      </div>
      {spot && phase === "done" && (
        <span
          ref={starRef}
          aria-hidden
          className="pointer-events-none fixed z-[4] -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_0_10px_rgb(255_255_255/0.9)]"
          style={{ left: spot.x, top: spot.y }}
        >
          <Sparkle size={18} />
        </span>
      )}
    </>
  );
}
