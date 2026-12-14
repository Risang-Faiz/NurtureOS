"use client";
/**
 * "Say hi" — a small pill pinned top-right once you've left the Opening, so
 * contact is one click away from anywhere on the hill. Hides again when the
 * Thanks section (the contact itself) is on screen.
 */
import { useEffect, useState } from "react";
import { GlassPill } from "@/components/GlassPill";
import { copy } from "@/content/copy";
import { Sparkle } from "@/effects/Sparkle";
import { useSmoothScroll } from "@/lib/motion/SmoothScroll";

export function SayHi() {
  const { scrollTo } = useSmoothScroll();
  const [pastOpening, setPastOpening] = useState(false);
  const [atEnding, setAtEnding] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastOpening(window.scrollY > window.innerHeight * 0.7);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const ending = document.getElementById("ending");
    const io = ending ? new IntersectionObserver(([e]) => setAtEnding(e.isIntersecting), { threshold: 0.25 }) : null;
    if (ending) io!.observe(ending);
    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
    };
  }, []);

  const shown = pastOpening && !atEnding;

  const link = (className: string) => (
    <a
      href="#ending"
      onClick={(e) => {
        e.preventDefault();
        scrollTo("#ending");
      }}
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
      className={className}
    >
      <Sparkle size={12} className="text-sun-600" />
      {copy.sayHi}
    </a>
  );
  const visibility = shown ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0";

  return (
    <GlassPill
      plain={link(
        `fixed top-4 right-4 z-40 inline-flex items-center gap-2 rounded-pill border border-white/60 bg-white/80 px-4 py-2 text-sm font-semibold text-ink shadow-card backdrop-blur-md transition duration-500 ease-soft hover:-translate-y-0.5 hover:bg-white md:top-6 md:right-8 ${visibility}`,
      )}
      wrapClassName={`fixed top-4 right-4 z-40 transition duration-500 ease-soft md:top-6 md:right-8 ${visibility}`}
      face={link("glisse-pill-face inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold")}
    />
  );
}
