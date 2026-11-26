"use client";
/**
 * Dev-only time slider: scrub the time of day by hand, or let it follow scroll.
 * Also shows the live fps of the WebGL world and its quality level (engine/quality.ts).
 * Never rendered in production (see layout.tsx).
 */
import { useState } from "react";
import { HOME_END_T, timeLabel } from "./palette";
import { useQuality } from "./quality";
import { timeStore, useSkyTime, useTimeOverride } from "./world-store";

export function DevTimeSlider() {
  const t = useSkyTime();
  const override = useTimeOverride();
  const [open, setOpen] = useState(true);
  const following = override === null;
  const q = useQuality();

  return (
    <div
      className="fixed right-4 bottom-4 z-[100] w-64 rounded-2xl border border-white/60 bg-white/75 p-3 text-ink shadow-lg backdrop-blur-md"
      data-lenis-prevent
    >
      <div className="flex items-center justify-between gap-2">
        <span className="meta-label text-ink-soft">dev · sky time</span>
        <span className="meta-label tabular-nums text-ink-soft" title="Frames per second of the WebGL world, and its quality level (2 full, 1 lighter, 0 lightest)">
          {q.fps ? `${q.fps} fps` : "… fps"} · q{q.level}
        </span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="meta-label rounded-full px-2 py-0.5 text-ink-soft transition hover:bg-black/5"
          aria-expanded={open}
        >
          {open ? "hide" : "show"}
        </button>
      </div>

      {open && (
        <div className="mt-2 space-y-2">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">{timeLabel(t)}</span>
            <span className="tabular-nums text-ink-soft">t = {t.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={t}
            aria-label="Time of day"
            onChange={(e) => timeStore.setOverride(Number(e.target.value))}
            className="w-full accent-sky-700"
          />
          <div className="meta-label flex justify-between text-ink-soft">
            <span>0 morning</span>
            <span>{HOME_END_T} sunset</span>
            <span>1 night</span>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={following}
              onChange={(e) => timeStore.setOverride(e.target.checked ? null : t)}
            />
            Follow scroll
          </label>
        </div>
      )}
    </div>
  );
}
