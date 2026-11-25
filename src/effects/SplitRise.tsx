"use client";
/**
 * SplitRise — big type whose letters rise out of the clouds as you scroll in.
 * Each character is a span; a scrubbed GSAP/ScrollTrigger tween lifts them with
 * a small stagger while the section enters the screen. Screen readers get the
 * whole word once (aria-label), not letter by letter.
 * Reduced motion: letters are simply in place.
 */
import { useEffect, useRef, type ElementType } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

export function SplitRise({
  text,
  as: Tag = "span",
  className = "",
  trigger,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  /** CSS selector of the element whose scroll drives the rise (default: self). */
  trigger?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const chars = el.querySelectorAll<HTMLElement>("[data-char]");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        { yPercent: 70, opacity: 0, filter: "blur(8px)" },
        {
          yPercent: 0,
          opacity: 1,
          filter: "blur(0px)",
          ease: "power2.out",
          stagger: 0.06,
          scrollTrigger: {
            trigger: trigger ? document.querySelector(trigger) : el,
            start: "top 95%",
            end: "top 15%",
            scrub: 0.6,
          },
        },
      );
    }, el);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [trigger, text]);

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {/* Letters are grouped per word so lines only break between words. */}
      {text.split(" ").map((word, w, words) => (
        <span key={w} aria-hidden className="inline-block whitespace-nowrap">
          {Array.from(word).map((c, i) => (
            <span key={i} data-char className="inline-block will-change-transform">
              {c}
            </span>
          ))}
          {w < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </Tag>
  );
}
