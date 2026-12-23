"use client";
/**
 * Scribble — a hand-drawn mark (ref 14) that draws itself when it scrolls into
 * view. Each path gets pathLength=1, so a CSS transition from
 * stroke-dashoffset 1 → 0 "draws" it regardless of its real length.
 * Reduced motion: shown fully drawn. On a first visit it waits for the arrival
 * clouds to open.
 *
 * The built-in marks are placeholders until the owner draws real ones.
 */
import { useEffect, useRef, useState } from "react";
import { onArrival } from "@/lib/arrival";

export const SCRIBBLES = {
  /** A loose arrow curling down. viewBox 0 0 80 120 */
  arrowDown: [
    "M42 6 C30 22 22 38 30 54 C38 70 58 66 56 52 C54 40 36 44 34 60 C32 78 38 96 40 110",
    "M28 96 C32 102 36 106 40 111 C44 104 48 99 53 94",
  ],
  /** A quick underline swoosh. viewBox 0 0 200 24 */
  underline: ["M4 16 C40 8 90 6 140 10 C160 12 180 14 196 9"],
} as const;

const VIEWBOX: Record<keyof typeof SCRIBBLES, string> = {
  arrowDown: "0 0 80 120",
  underline: "0 0 200 24",
};

export function Scribble({
  mark,
  className = "",
  strokeWidth = 2.2,
  delay = 0,
}: {
  mark: keyof typeof SCRIBBLES;
  className?: string;
  strokeWidth?: number;
  delay?: number;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDrawn(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    const off = onArrival(() => io.observe(el));
    return () => {
      off();
      io.disconnect();
    };
  }, []);

  return (
    <svg ref={ref} aria-hidden viewBox={VIEWBOX[mark]} fill="none" className={className}>
      {SCRIBBLES[mark].map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="scribble-path"
          style={{
            strokeDashoffset: drawn ? 0 : 1,
            transitionDelay: `${delay + i * 0.55}s`,
          }}
        />
      ))}
    </svg>
  );
}
