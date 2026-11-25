"use client";
/**
 * IridescentThread — one shimmering thread that winds down the Work section,
 * stitching the project cards together, with a small iridescent ring at each
 * card (refs 3 / 5). Work section only.
 *
 * How it works:
 * - Each card marks its stitch point with a `[data-thread-anchor]` element.
 *   On mount/resize we read those points (relative to the container) and build
 *   one smooth path through them: vertical cubic curves, so the thread swings
 *   side to side like a ribbon falling down the hill.
 * - Colour: a tall gradient (lime → butter → pink → lilac → sky → mint) in
 *   page space; since the thread runs downward, colours flow along its length.
 *   The gradient slowly slides (SMIL) so the thread shimmers. A blurred copy
 *   underneath gives the glow.
 * - Drawing: pathLength=1 + stroke-dashoffset scrubbed by ScrollTrigger, so the
 *   thread grows as you scroll. Each ring's arc fills as the thread reaches its
 *   card, like a progress ring.
 * - Reduced motion: thread fully drawn, rings full, no shimmer.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { ScrollTrigger } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

const COLORS = ["#c9f27a", "#ffe98a", "#ff9ecf", "#b8a6ff", "#8fd3ff", "#a6f0c6", "#c9f27a"];

type Pt = { x: number; y: number };

function buildPath(points: Pt[]) {
  if (points.length === 0) return "";
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dy = (b.y - a.y) * 0.5;
    d += ` C ${a.x},${a.y + dy} ${b.x},${b.y - dy} ${b.x},${b.y}`;
  }
  return d;
}

export function IridescentThread({
  containerRef,
  labels,
}: {
  containerRef: RefObject<HTMLElement | null>;
  /** Text inside each ring ("01", "02"…), in anchor order. */
  labels: string[];
}) {
  const [geo, setGeo] = useState<{ w: number; h: number; d: string; anchors: Pt[] }>({ w: 0, h: 0, d: "", anchors: [] });
  const mainRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const ringRefs = useRef<(SVGCircleElement | null)[]>([]);
  const [reduced] = useState(prefersReducedMotion);

  // Measure anchors.
  useEffect(() => {
    const box = containerRef.current;
    if (!box) return;
    const measure = () => {
      const b = box.getBoundingClientRect();
      const anchors = [...box.querySelectorAll<HTMLElement>("[data-thread-anchor]")].map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top };
      });
      if (anchors.length === 0) return;
      // Start above the first card, end below the last, near the middle.
      const start = { x: b.width / 2, y: 0 };
      const end = { x: b.width / 2, y: b.height };
      setGeo({ w: b.width, h: b.height, d: buildPath([start, ...anchors, end]), anchors });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [containerRef]);

  // Scroll-drawn thread + filling rings.
  useEffect(() => {
    const box = containerRef.current;
    const main = mainRef.current;
    const glow = glowRef.current;
    if (!box || !main || !glow || !geo.d) return;
    const rings = ringRefs.current.filter(Boolean) as SVGCircleElement[];
    const anchorT = geo.anchors.map((a) => a.y / geo.h);

    const apply = (p: number) => {
      const off = String(1 - p);
      main.style.strokeDashoffset = off;
      glow.style.strokeDashoffset = off;
      rings.forEach((ring, i) => {
        const fill = Math.min(1, Math.max(0, (p - anchorT[i] + 0.06) / 0.1));
        ring.style.strokeDashoffset = String(1 - fill);
      });
    };

    if (reduced) {
      apply(1);
      return;
    }
    const st = ScrollTrigger.create({
      trigger: box,
      start: "top 65%",
      end: "bottom 65%",
      scrub: 0.4,
      onUpdate: (self) => apply(self.progress),
    });
    apply(st.progress);
    return () => st.kill();
  }, [containerRef, geo, reduced]);

  if (!geo.d) return null;

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      viewBox={`0 0 ${geo.w} ${geo.h}`}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="thread-irid" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={geo.h / 2} spreadMethod="repeat">
          {COLORS.map((c, i) => (
            <stop key={i} offset={i / (COLORS.length - 1)} stopColor={c} />
          ))}
          {!reduced && (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              from="0 0"
              to={`0 ${geo.h / 2}`}
              dur="14s"
              repeatCount="indefinite"
            />
          )}
        </linearGradient>
        <linearGradient id="ring-irid" x1="0" y1="0" x2="1" y2="1">
          {COLORS.slice(0, 5).map((c, i) => (
            <stop key={i} offset={i / 4} stopColor={c} />
          ))}
        </linearGradient>
        <filter id="thread-glow" x="-20%" y="-5%" width="140%" height="110%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <path
        ref={glowRef}
        d={geo.d}
        pathLength={1}
        fill="none"
        stroke="url(#thread-irid)"
        strokeWidth="12"
        strokeOpacity="0.55"
        strokeLinecap="round"
        filter="url(#thread-glow)"
        style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
      />
      <path
        ref={mainRef}
        d={geo.d}
        pathLength={1}
        fill="none"
        stroke="url(#thread-irid)"
        strokeWidth="3.5"
        strokeLinecap="round"
        style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
      />

      {geo.anchors.map((a, i) => (
        <g key={i} transform={`translate(${a.x} ${a.y})`}>
          <circle r="24" fill="rgb(7 26 31 / 0.72)" />
          <circle r="17" fill="none" stroke="white" strokeOpacity="0.2" strokeWidth="4" />
          <circle
            ref={(el) => {
              ringRefs.current[i] = el;
            }}
            r="17"
            fill="none"
            stroke="url(#ring-irid)"
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={1}
            transform="rotate(-90)"
            style={{ strokeDasharray: 1, strokeDashoffset: 1 }}
          />
          <text textAnchor="middle" dy="4" fontSize="11" fontWeight="600" fill="white" letterSpacing="0.5">
            {labels[i]}
          </text>
        </g>
      ))}
    </svg>
  );
}
