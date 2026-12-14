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
 * - Spin the record = spin the time: dragging the disc round with a mouse or
 *   pen turns it under the pointer (the angle around the centre), and the day
 *   turns with it: clockwise = later (one full turn = 0.4 of the day), through
 *   worldStore.setScrub, so sky, sun and light all follow. A drag only starts
 *   after 6 px, so a click on a ring is still a click. On release the disc keeps
 *   the flick's speed and slows back to its idle spin, and the day eases back
 *   to where the scroll is. Touch screens keep plain scrolling over the record.
 * - Reduced motion: no idle spin, the arm moves instantly; dragging still
 *   works and the day jumps back on release.
 *
 * - Experiment recordMusic (effects/music.ts): the centre dot is a play
 *   button. Hover shows a thin ▶, playing shows ❚❚, loading a small dashed
 *   ring that turns. While a record plays: the disc turns with the song
 *   (60°/s × playback speed) instead of the scroll, the tonearm rests on the
 *   outer groove (hovering a ring only lights its words), a thin arc round
 *   the edge draws the song's progress, and dragging scratches: the playback
 *   speed follows the hand (forward only, 0.3–2.5×) while the day still turns,
 *   then eases back to 1×. The caption under the record says what is playing.
 *   With recordMusicSparkle on, a small ✦ flies off the rim on beats (a quick
 *   jump in the analyser's mid bands, at most one every 1.5 s; never with
 *   reduced motion).
 *
 * Decorative + pointer only: the accessible way in is the chapter list next
 * to it (and its "put on a record" button), so the SVG is aria-hidden and its
 * links are not tab stops.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { copy } from "@/content/copy";
import { worldStore } from "@/engine/world-store";
import { experiments } from "@/lib/experiments";
import { gsap } from "@/lib/motion/gsap";
import { DUR } from "@/lib/motion/tokens";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { music, useMusic } from "./music";
import { Scribble } from "./Scribble";
import { Sparkle } from "./Sparkle";

const MUSIC = experiments.recordMusic;
/** Disc speed while a record plays, at 1× (deg/s). Slower than a real 33 rpm so the words stay readable. */
const PLAY_SPEED = 60;
const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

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

/** While a record plays the needle sits here: the outer groove. */
const PLAY_RADIUS = R * 0.93;

const circlePath = (r: number) => `M ${C - r},${C} a ${r},${r} 0 1,1 ${2 * r},0 a ${r},${r} 0 1,1 ${-2 * r},0`;

export function RecordIndex({
  entries,
  activeId,
  onHover,
  onSelect,
  dragHint,
  className = "",
}: {
  entries: RecordEntry[];
  activeId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  /** Small note telling mouse users the record can be spun. */
  dragHint?: string;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const discRef = useRef<SVGGElement>(null);
  const armRef = useRef<SVGGElement>(null);
  const hovering = useRef(false);
  const firstArm = useRef(true);
  const progressRef = useRef<SVGCircleElement>(null);
  const m = useMusic();
  const playing = MUSIC && (m.status === "playing" || m.status === "loading");
  const playingRef = useRef(playing);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);
  const [centreHover, setCentreHover] = useState(false);
  /** Set by a drag, so the click that ends it doesn't select a ring. */
  const dragged = useRef(false);

  // Inner ring first; outermost chapter sits near the edge.
  const rings = useMemo(() => {
    const inner = R * 0.42;
    const outer = R * 0.9;
    const step = entries.length > 1 ? (outer - inner) / (entries.length - 1) : 0;
    return entries.map((e, i) => ({ ...e, r: inner + step * i, offset: `${8 + i * 21}%` }));
  }, [entries]);

  const restRadius = R * 0.97;

  // Spin, and spinning by hand.
  useEffect(() => {
    const disc = discRef.current;
    const svg = svgRef.current;
    if (!disc || !svg) return;
    const reduced = prefersReducedMotion();

    let angle = 0;
    let speed = 9; // deg/s
    let lastY = window.scrollY;
    let visible = false;
    const draw = () => disc.setAttribute("transform", `rotate(${angle.toFixed(2)} ${C} ${C})`);

    // Dragging by hand.
    const DAY_PER_TURN = 0.4;
    const scrub = { v: 0 };
    const rate = { v: 1 };
    const easeRateBack = () => {
      if (rate.v === 1) return;
      gsap.to(rate, { v: 1, duration: DUR.slow, ease: "soft", onUpdate: () => music.setRate(rate.v) });
    };
    let drag: {
      id: number;
      startX: number;
      startY: number;
      last: number; // pointer angle (deg) around the centre
      live: boolean; // past the 6 px threshold
      vel: number; // deg/s, for the flick
      at: number;
    } | null = null;
    const pointerAngle = (e: PointerEvent) => {
      const m = svg.getScreenCTM();
      if (!m) return 0;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      return (Math.atan2(p.y - C, p.x - C) * 180) / Math.PI;
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      if ((e.target as Element).closest?.("[data-play]")) return;
      gsap.killTweensOf(scrub);
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, last: pointerAngle(e), live: false, vel: 0, at: performance.now() };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.live) {
        if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return;
        drag.live = true;
        dragged.current = true;
        svg.setAttribute("data-dragging", "");
        try {
          svg.setPointerCapture(e.pointerId);
        } catch {
          /* synthetic events can't be captured */
        }
      }
      const a = pointerAngle(e);
      let d = a - drag.last;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      drag.last = a;
      const now = performance.now();
      const dt = Math.max(1, now - drag.at) / 1000;
      drag.at = now;
      drag.vel += (d / dt - drag.vel) * 0.35;
      angle = (angle + d) % 360;
      draw();
      // Scratch: the hand sets the playback speed (forward only).
      if (playingRef.current) {
        gsap.killTweensOf(rate);
        rate.v = Math.min(2.5, Math.max(0.3, drag.vel / PLAY_SPEED));
        music.setRate(rate.v);
      }
      scrub.v += (d / 360) * DAY_PER_TURN;
      worldStore.setScrub(scrub.v);
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const wasLive = drag.live;
      const vel = drag.vel;
      drag = null;
      svg.removeAttribute("data-dragging");
      if (!wasLive) return;
      // Let the click that follows this release pass without selecting a ring.
      window.setTimeout(() => (dragged.current = false), 0);
      easeRateBack();
      if (reduced) {
        scrub.v = 0;
        worldStore.setScrub(0);
        return;
      }
      speed = playingRef.current ? Math.max(0, Math.min(720, vel)) : Math.max(-720, Math.min(720, vel)); // the flick carries on, then slows
      gsap.to(scrub, { v: 0, duration: 1.6, ease: "drift", onUpdate: () => worldStore.setScrub(scrub.v) });
    };
    svg.addEventListener("pointerdown", onDown);
    svg.addEventListener("pointermove", onMove);
    svg.addEventListener("pointerup", onUp);
    svg.addEventListener("pointercancel", onUp);

    const tick = (_t: number, deltaMs: number) => {
      if (!visible || drag?.live) return;
      const dt = Math.min(deltaMs, 64) / 1000;
      const y = window.scrollY;
      const scrollSpeed = Math.abs(y - lastY) / Math.max(dt, 0.001);
      lastY = y;
      const target = playingRef.current
        ? PLAY_SPEED * music.rate()
        : hovering.current
          ? 1.2
          : 9 + Math.min(scrollSpeed * 0.03, 60);
      speed += (target - speed) * Math.min(1, dt * 3);
      angle = (angle + speed * dt) % 360;
      draw();
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      lastY = window.scrollY;
      if (MUSIC) music.setRecordVisible(visible);
    });
    io.observe(svg);
    if (!reduced) gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
      gsap.killTweensOf(scrub);
      gsap.killTweensOf(rate);
      if (MUSIC) {
        music.setRate(1);
        music.setRecordVisible(false);
      }
      worldStore.setScrub(0);
      svg.removeEventListener("pointerdown", onDown);
      svg.removeEventListener("pointermove", onMove);
      svg.removeEventListener("pointerup", onUp);
      svg.removeEventListener("pointercancel", onUp);
    };
  }, []);

  // Tonearm follows the active ring.
  useEffect(() => {
    const arm = armRef.current;
    if (!arm) return;
    const ring = rings.find((r) => r.id === activeId);
    hovering.current = !!ring;
    // While a record plays the needle stays in the outer groove.
    const rotation = armAngle(playing ? PLAY_RADIUS : ring ? ring.r : restRadius);
    if (firstArm.current || prefersReducedMotion()) {
      firstArm.current = false;
      gsap.set(arm, { rotation, svgOrigin: `${PIVOT.x} ${PIVOT.y}` });
    } else {
      gsap.to(arm, { rotation, svgOrigin: `${PIVOT.x} ${PIVOT.y}`, duration: DUR.slow, ease: "soft" });
    }
  }, [activeId, rings, restRadius, playing]);

  // The progress arc round the edge, while a record is on.
  const showProgress = MUSIC && m.status !== "idle";
  useEffect(() => {
    const arc = progressRef.current;
    if (!showProgress || !arc) return;
    const draw = () => arc.setAttribute("stroke-dashoffset", String(1 - music.progress().at));
    draw();
    gsap.ticker.add(draw);
    return () => gsap.ticker.remove(draw);
  }, [showProgress]);

  return (
    <div className={`relative ${className}`}>
      <svg
        ref={svgRef}
        viewBox="-20 -20 660 640"
        className="block h-full w-full cursor-grab overflow-visible text-white select-none data-[dragging]:cursor-grabbing [@media(pointer:coarse)]:cursor-auto"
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
                  if (!dragged.current) onSelect(ring.id);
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
                  style={{ transition: "stroke-opacity var(--dur-quick) var(--ease-soft), stroke-width var(--dur-quick) var(--ease-soft)" }}
                />
                <text
                  dy="-9"
                  fill="white"
                  fillOpacity={active ? 1 : 0.82}
                  style={{ transition: "fill-opacity var(--dur-quick) var(--ease-soft)" }}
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
        {MUSIC ? (
          <PlayButton
            status={m.status}
            hover={centreHover}
            onHover={setCentreHover}
            onPress={() => music.toggle()}
            disabled={!m.track}
          />
        ) : (
          <circle cx={C} cy={C} r={R * 0.075} fill="white" />
        )}

        {/* Song progress: a thin arc drawn round the edge, like the sun's arc. */}
        {showProgress && (
          <circle
            ref={progressRef}
            cx={C}
            cy={C}
            r={R + 12}
            fill="none"
            stroke="white"
            strokeOpacity="0.75"
            strokeWidth="1.4"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset="1"
            transform={`rotate(-90 ${C} ${C})`}
            className="appear"
          />
        )}

        {/* Tonearm */}
        <g ref={armRef}>
          <line x1={PIVOT.x} y1={PIVOT.y} x2={PIVOT.x + ARM - 26} y2={PIVOT.y} stroke="white" strokeWidth="4" strokeLinecap="round" />
          <g transform={`translate(${PIVOT.x + ARM - 30} ${PIVOT.y}) rotate(-24)`}>
            <rect x="-4" y="-9" width="40" height="18" rx="4" fill="white" fillOpacity="0.92" />
            <rect x="28" y="-3" width="10" height="6" rx="2" fill="white" />
            {playing && <circle cx="36" cy="0" r="5" fill="white" className="needle-glint" />}
          </g>
        </g>
        <circle cx={PIVOT.x} cy={PIVOT.y} r="16" fill="none" stroke="white" strokeWidth="3" />
        <circle cx={PIVOT.x} cy={PIVOT.y} r="5" fill="white" />
      </svg>

      {MUSIC && playing && m.track ? (
        <NowPlaying />
      ) : MUSIC && centreHover ? (
        <p aria-hidden className="serif-accent pointer-events-none absolute -bottom-1 left-[6%] -rotate-3 text-base md:text-lg">
          {copy.contents.music.dropHint}
          <Scribble mark="arrowDown" className="absolute -top-16 left-[70%] h-14 w-10 rotate-[200deg] opacity-80" />
        </p>
      ) : (
        dragHint && (
          <p
            aria-hidden
            className="serif-accent pointer-events-none absolute -bottom-1 left-[6%] -rotate-3 text-base opacity-80 md:text-lg [@media(pointer:coarse)]:hidden"
          >
            ↻ {dragHint}
          </p>
        )
      )}
      {MUSIC && experiments.recordMusicSparkle && playing && <BeatSparkles />}
      <Sparkle size={16} delay={0.2} className="absolute top-[6%] left-[8%] text-white" />
      <Sparkle size={11} delay={1.1} className="absolute top-[38%] -left-[2%] text-white" />
      <Sparkle size={13} delay={1.8} className="absolute right-[4%] bottom-[10%] text-white" />
      <Sparkle size={10} delay={0.6} className="absolute bottom-[2%] left-[30%] text-white" />
    </div>
  );
}

/** The centre of the record as a play / pause button (experiment recordMusic). */
function PlayButton({
  status,
  hover,
  onHover,
  onPress,
  disabled,
}: {
  status: "idle" | "loading" | "playing" | "paused";
  hover: boolean;
  onHover: (v: boolean) => void;
  onPress: () => void;
  disabled: boolean;
}) {
  const on = status === "playing" || status === "loading";
  const open = hover || on; // the dot opens into a ring
  const r = R * 0.075;
  return (
    <g
      data-play
      className={disabled ? undefined : "cursor-pointer"}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onPress();
      }}
    >
      {/* Generous invisible hit area: ≥ 44 px even on a phone. */}
      <circle cx={C} cy={C} r={R * 0.19} fill="transparent" />
      <circle
        cx={C}
        cy={C}
        r={open ? R * 0.11 : r}
        fill="white"
        fillOpacity={open ? 0.1 : 1}
        stroke="white"
        strokeWidth={open ? 1.6 : 0}
        style={{ transition: "r var(--dur-base) var(--ease-soft), fill-opacity var(--dur-quick) var(--ease-soft)" }}
      />
      {status === "loading" && (
        <circle
          cx={C}
          cy={C}
          r={R * 0.145}
          fill="none"
          stroke="white"
          strokeWidth="1.4"
          strokeDasharray="4 7"
          className="record-loading"
          style={{ transformOrigin: `${C}px ${C}px` }}
        />
      )}
      {on ? (
        <g fill="white">
          <rect x={C - 8} y={C - 10} width="4.5" height="20" rx="1.5" />
          <rect x={C + 3.5} y={C - 10} width="4.5" height="20" rx="1.5" />
        </g>
      ) : (
        hover && (
          <path
            d={`M ${C - 5} ${C - 10} L ${C + 10} ${C} L ${C - 5} ${C + 10} Z`}
            fill="none"
            stroke="white"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        )
      )}
    </g>
  );
}

/** "now playing — Title" + SIDE A · 01/03 · 1:24 · credit, under the record. */
function NowPlaying() {
  const m = useMusic();
  const [time, setTime] = useState(() => music.progress().time);
  useEffect(() => {
    const id = window.setInterval(() => setTime(music.progress().time), 500);
    return () => window.clearInterval(id);
  }, []);
  if (!m.track) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div aria-hidden className="pointer-events-none absolute -bottom-6 left-[6%] -rotate-3">
      <p className="serif-accent text-base md:text-lg">
        {copy.contents.music.nowPlaying} — {m.track.title}
      </p>
      <p className="meta-label mt-1 whitespace-nowrap opacity-75 tabular-nums">
        {copy.contents.music.side} · {pad(m.index + 1)}/{pad(m.count)} · {fmt(time)} · {m.track.credit}
      </p>
    </div>
  );
}

/** ✦ flying off the record on strong beats (experiment recordMusicSparkle). */
function BeatSparkles() {
  const [sparks, setSparks] = useState<{ id: number; angle: number }[]>([]);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const levels = [0, 0, 0, 0];
    let last = 0;
    let prev = 0;
    let id = 0;
    const tick = () => {
      const now = performance.now();
      music.levels(levels);
      // A beat = a quick jump in the mid bands (plucks, drums), not a steady pad.
      const e = levels[1] * 0.6 + levels[2] * 0.4;
      const jump = e - prev;
      prev = e;
      if (jump > 0.25 && now - last > 1500) {
        last = now;
        const spark = { id: ++id, angle: Math.random() * 360 };
        setSparks((list) => [...list.slice(-3), spark]);
        window.setTimeout(() => setSparks((list) => list.filter((x) => x.id !== spark.id)), 1300);
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 [container-type:size]">
      {sparks.map((s) => (
        <span
          key={s.id}
          className="beat-spark absolute top-1/2 left-1/2"
          style={{ "--a": `${s.angle}deg` } as React.CSSProperties}
        >
          <Sparkle size={12} className="text-white" />
        </span>
      ))}
    </div>
  );
}
