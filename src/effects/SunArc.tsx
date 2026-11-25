"use client";
/**
 * SunArc — the thin line the sun travels along today (ref 1).
 *
 * How it works:
 * - The arc is the sun's real path: for t = 0 … sunset we sample the palette,
 *   project with the same sunBase()/sunScreen() the sky shader uses, and join
 *   the points. So the WebGL sun always sits exactly on the line.
 * - The part of the day already passed is dashed, the rest is a fading solid
 *   line; a ring marks the sun with a dashed guide up to "Today / 06.30", the
 *   hill's clock (time on the hill, not the visitor's).
 * - On load the arc draws itself: a mask stroke animates from 0 to full length.
 * - Updates write straight to SVG attributes from the world store (no React
 *   re-render per scroll frame). Opacity follows world.arc.
 */
import { useEffect, useRef } from "react";
import { formatClock, HOME_END_T, sampleSky } from "@/engine/palette";
import { sunBase, sunScreen } from "@/engine/projection";
import { onWorld } from "@/engine/world-store";

const STEPS = 48;

export function SunArc({ todayLabel }: { todayLabel: string }) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const past = useRef<SVGPathElement>(null);
  const future = useRef<SVGPathElement>(null);
  const reveal = useRef<SVGPathElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const guide = useRef<SVGLineElement>(null);
  const guideDown = useRef<SVGLineElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let w = window.innerWidth;
    let h = window.innerHeight;
    const onResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      svg.current?.setAttribute("viewBox", `0 0 ${w} ${h}`);
    };
    onResize();
    window.addEventListener("resize", onResize);

    const unsubscribe = onWorld((world) => {
      if (root.current) root.current.style.opacity = String(world.arc);
      if (world.arc < 0.01) return;

      const base = sunBase(world);
      const toPx = (t: number) => {
        const s = sampleSky(t);
        const p = sunScreen(s.sunX, s.sunY, base);
        return [p.x * w, (1 - p.y) * h] as const;
      };
      const now = Math.min(world.t, HOME_END_T);
      let pastD = "";
      let futureD = "";
      let fullD = "";
      for (let i = 0; i <= STEPS; i++) {
        const t = (i / STEPS) * HOME_END_T;
        const [x, y] = toPx(t);
        const seg = `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
        fullD += seg;
        if (t <= now) pastD += seg;
      }
      const [sx, sy] = toPx(now);
      pastD += `L${sx.toFixed(1)},${sy.toFixed(1)}`;
      futureD = `M${sx.toFixed(1)},${sy.toFixed(1)}`;
      for (let i = 0; i <= STEPS; i++) {
        const t = (i / STEPS) * HOME_END_T;
        if (t <= now) continue;
        const [x, y] = toPx(t);
        futureD += `L${x.toFixed(1)},${y.toFixed(1)}`;
      }

      past.current?.setAttribute("d", pastD);
      future.current?.setAttribute("d", futureD);
      reveal.current?.setAttribute("d", fullD);
      ring.current?.setAttribute("cx", sx.toFixed(1));
      ring.current?.setAttribute("cy", sy.toFixed(1));
      guide.current?.setAttribute("x1", sx.toFixed(1));
      guide.current?.setAttribute("x2", sx.toFixed(1));
      guide.current?.setAttribute("y1", (sy - 26).toFixed(1));
      guide.current?.setAttribute("y2", (sy - 90).toFixed(1));
      guideDown.current?.setAttribute("x1", sx.toFixed(1));
      guideDown.current?.setAttribute("x2", sx.toFixed(1));
      guideDown.current?.setAttribute("y1", (sy + 26).toFixed(1));
      guideDown.current?.setAttribute("y2", Math.min(h, sy + 260).toFixed(1));
      if (label.current) label.current.style.transform = `translate(${sx}px, ${sy - 136}px) translateX(-50%)`;
      if (clock.current) clock.current.textContent = formatClock(sampleSky(world.t).hour);
    });

    return () => {
      window.removeEventListener("resize", onResize);
      unsubscribe();
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="pointer-events-none fixed inset-0 -z-[5] text-white" style={{ opacity: 0 }}>
      <svg ref={svg} className="absolute inset-0 h-full w-full overflow-visible" fill="none">
        <defs>
          <linearGradient id="sunarc-fade" gradientUnits="userSpaceOnUse" x1="0" x2="100%" y1="0" y2="0">
            <stop offset="0" stopColor="white" stopOpacity="0.85" />
            <stop offset="1" stopColor="white" stopOpacity="0.15" />
          </linearGradient>
          <mask id="sunarc-reveal" maskUnits="userSpaceOnUse">
            <path ref={reveal} className="sunarc-draw" stroke="white" strokeWidth="80" pathLength={1} />
          </mask>
        </defs>
        <g mask="url(#sunarc-reveal)">
          <path ref={past} stroke="white" strokeOpacity="0.9" strokeWidth="2" strokeDasharray="6 7" strokeLinecap="round" />
          <path ref={future} stroke="url(#sunarc-fade)" strokeWidth="1.5" />
        </g>
        <line ref={guide} stroke="white" strokeOpacity="0.55" strokeDasharray="3 5" />
        <line ref={guideDown} stroke="white" strokeOpacity="0.25" strokeDasharray="3 6" />
        <circle ref={ring} r="20" stroke="white" strokeOpacity="0.9" strokeWidth="1.5" />
      </svg>
      <div ref={label} className="absolute top-0 left-0 text-center leading-tight">
        <div className="text-sm font-medium opacity-60">{todayLabel}</div>
        <span ref={clock} className="text-base font-semibold tabular-nums" />
      </div>
    </div>
  );
}
