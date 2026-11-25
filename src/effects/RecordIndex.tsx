"use client";
/**
 * RecordIndex — a spinning record used as the table of contents (ref 14).
 *
 * How it works:
 * - SVG record: thin white grooves, a white centre dot, and one ring per
 *   chapter with its name written along the groove (<textPath> on a circle).
 * - Spin: a GSAP ticker turns the disc ~9°/s, faster while the page scrolls
 *   (scroll speed is read each tick and smoothed). It slows almost to a stop
 *   while hovered so the words can be read. The ticker only runs while the
 *   record is on screen (IntersectionObserver).
 * - Tonearm: pivots outside the record. For a target groove radius r the arm
 *   angle is solved with the law of cosines, so the needle lands exactly on
 *   that ring. Hovering a ring (or the matching list item, via `activeId`)
 *   swings the arm there; leaving returns it to the outer groove.
 * - Clicking a ring calls onSelect(id) (the section scrolls there).
 * - Reduced motion: no spin, the arm moves instantly.
 *
 * Decorative + pointer only: the accessible way in is the chapter list next
 * to it, so the SVG is aria-hidden and its links are not tab stops.
 */
import { useEffect, useMemo, useRef } from "react";
import { gsap } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { Sparkle } from "./Sparkle";

export type RecordEntry = { id: string; number: string; title: string; line: string };

const C = 300; // centre (viewBox units)
const R = 270; // record radius
const PIVOT = { x: C + R * 0.98, y: C - R * 0.9 };
const D = Math.hypot(C - PIVOT.x, C - PIVOT.y);
const ARM = D * 0.97;

/** Arm angle (deg) that puts the needle on radius r. */
function armAngle(r: number) {
  const base = Math.atan2(C - PIVOT.y, C - PIVOT.x);
  const cos = (D * D + ARM * ARM - r * r) / (2 * D * ARM);
  const theta = Math.acos(Math.min(1, Math.max(-1, cos)));
  return ((base - theta) * 180) / Math.PI;
}

const circlePath = (r: number) => `M ${C - r},${C} a ${r},${r} 0 1,1 ${2 * r},0 a ${r},${r} 0 1,1 ${-2 * r},0`;

export function RecordIndex({
  entries,
  activeId,
  onHover,
  onSelect,
  className = "",
}: {
  entries: RecordEntry[];
  activeId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const discRef = useRef<SVGGElement>(null);
  const armRef = useRef<SVGGElement>(null);
  const hovering = useRef(false);
  const firstArm = useRef(true);

  // Inner ring first; outermost chapter sits near the edge.
  const rings = useMemo(() => {
    const inner = R * 0.42;
    const outer = R * 0.9;
    const step = entries.length > 1 ? (outer - inner) / (entries.length - 1) : 0;
    return entries.map((e, i) => ({ ...e, r: inner + step * i, offset: `${8 + i * 21}%` }));
  }, [entries]);

  const restRadius = R * 0.97;

  // Spin.
  useEffect(() => {
    const disc = discRef.current;
    const svg = svgRef.current;
    if (!disc || !svg || prefersReducedMotion()) return;

    let angle = 0;
    let speed = 9; // deg/s
    let lastY = window.scrollY;
    let visible = false;

    const tick = (_t: number, deltaMs: number) => {
      if (!visible) return;
      const dt = Math.min(deltaMs, 64) / 1000;
      const y = window.scrollY;
      const scrollSpeed = Math.abs(y - lastY) / Math.max(dt, 0.001);
      lastY = y;
      const target = hovering.current ? 1.2 : 9 + Math.min(scrollSpeed * 0.03, 60);
      speed += (target - speed) * Math.min(1, dt * 3);
      angle = (angle + speed * dt) % 360;
      disc.setAttribute("transform", `rotate(${angle.toFixed(2)} ${C} ${C})`);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      lastY = window.scrollY;
    });
    io.observe(svg);
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
    };
  }, []);

  // Tonearm follows the active ring.
  useEffect(() => {
    const arm = armRef.current;
    if (!arm) return;
    const ring = rings.find((r) => r.id === activeId);
    hovering.current = !!ring;
    const rotation = armAngle(ring ? ring.r : restRadius);
    if (firstArm.current || prefersReducedMotion()) {
      firstArm.current = false;
      gsap.set(arm, { rotation, svgOrigin: `${PIVOT.x} ${PIVOT.y}` });
    } else {
      gsap.to(arm, { rotation, svgOrigin: `${PIVOT.x} ${PIVOT.y}`, duration: 0.7, ease: "power3.out" });
    }
  }, [activeId, rings, restRadius]);

  return (
    <div className={`relative ${className}`}>
      <svg
        ref={svgRef}
        viewBox="-20 -20 660 640"
        className="block h-full w-full overflow-visible text-white"
        aria-hidden
        onMouseLeave={() => onHover(null)}
      >
        {/* Disc (rotates) */}
        <g ref={discRef}>
          <circle cx={C} cy={C} r={R} fill="white" fillOpacity="0.05" stroke="white" strokeOpacity="0.55" strokeWidth="1.2" />
          {Array.from({ length: 9 }, (_, i) => (
            <circle
              key={i}
              cx={C}
              cy={C}
              r={R * (0.3 + i * 0.08)}
              fill="none"
              stroke="white"
              strokeOpacity={0.12 + (i % 3) * 0.05}
              strokeDasharray={i % 2 ? "2 6" : undefined}
            />
          ))}

          {rings.map((ring) => {
            const active = ring.id === activeId;
            const pathId = `record-ring-${ring.id}`;
            return (
              <a
                key={ring.id}
                href={`#${ring.id}`}
                tabIndex={-1}
                onMouseEnter={() => onHover(ring.id)}
                onClick={(e) => {
                  e.preventDefault();
                  onSelect(ring.id);
                }}
                className="cursor-pointer"
              >
                <path id={pathId} d={circlePath(ring.r)} fill="none" />
                {/* Fat invisible stroke = the whole groove is the hit area. */}
                <circle cx={C} cy={C} r={ring.r} fill="none" stroke="transparent" strokeWidth="36" pointerEvents="stroke" />
                <circle
                  cx={C}
                  cy={C}
                  r={ring.r}
                  fill="none"
                  stroke="white"
                  strokeOpacity={active ? 0.9 : 0.3}
                  strokeWidth={active ? 1.6 : 1}
                  style={{ transition: "stroke-opacity .3s, stroke-width .3s" }}
                />
                <text
                  dy="-9"
                  fill="white"
                  fillOpacity={active ? 1 : 0.82}
                  style={{ transition: "fill-opacity .3s" }}
                >
                  <textPath href={`#${pathId}`} startOffset={ring.offset}>
                    <tspan fontSize="15" fontWeight="600" letterSpacing="1.5">
                      {ring.number} {ring.title.toUpperCase()}
                    </tspan>
                    <tspan fontSize="17" fontFamily="var(--font-serif)" fontStyle="italic" dx="10">
                      {ring.line}
                    </tspan>
                  </textPath>
                </text>
              </a>
            );
          })}

          <circle cx={C} cy={C} r={R * 0.16} fill="white" fillOpacity="0.12" />
        </g>

        {/* Centre dot stays still (the "sun" of the record). */}
        <circle cx={C} cy={C} r={R * 0.075} fill="white" />

        {/* Tonearm */}
        <g ref={armRef}>
          <line x1={PIVOT.x} y1={PIVOT.y} x2={PIVOT.x + ARM - 26} y2={PIVOT.y} stroke="white" strokeWidth="4" strokeLinecap="round" />
          <g transform={`translate(${PIVOT.x + ARM - 30} ${PIVOT.y}) rotate(-24)`}>
            <rect x="-4" y="-9" width="40" height="18" rx="4" fill="white" fillOpacity="0.92" />
            <rect x="28" y="-3" width="10" height="6" rx="2" fill="white" />
          </g>
        </g>
        <circle cx={PIVOT.x} cy={PIVOT.y} r="16" fill="none" stroke="white" strokeWidth="3" />
        <circle cx={PIVOT.x} cy={PIVOT.y} r="5" fill="white" />
      </svg>

      <Sparkle size={16} delay={0.2} className="absolute top-[6%] left-[8%] text-white" />
      <Sparkle size={11} delay={1.1} className="absolute top-[38%] -left-[2%] text-white" />
      <Sparkle size={13} delay={1.8} className="absolute right-[4%] bottom-[10%] text-white" />
      <Sparkle size={10} delay={0.6} className="absolute bottom-[2%] left-[30%] text-white" />
    </div>
  );
}
