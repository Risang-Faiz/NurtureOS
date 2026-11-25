"use client";
import { useEffect, useState } from "react";
import { useSkyTime } from "@/engine/world-store";

/** Reads a static CSS variable's value from :root once, after paint. */
function useCssVar(name: string) {
  const [value, setValue] = useState("");
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      setValue(getComputedStyle(document.documentElement).getPropertyValue(name).trim()),
    );
    return () => cancelAnimationFrame(id);
  }, [name]);
  return value;
}

export function Swatch({ name }: { name: string }) {
  const value = useCssVar(`--color-${name}`);
  return (
    <figure className="w-28">
      <div
        className="h-20 rounded-2xl border border-black/5 shadow-sm"
        style={{ background: `var(--color-${name})` }}
      />
      <figcaption className="mt-2 text-xs">
        <div className="font-medium">{name}</div>
        <div className="font-mono text-ink-soft">{value || "…"}</div>
      </figcaption>
    </figure>
  );
}

export function LiveVar({ name }: { name: string }) {
  const t = useSkyTime();
  const [value, setValue] = useState("");
  useEffect(() => {
    // Read after the engine's rAF write.
    // Computed style: covers both engine-written values and static defaults.
    const id = requestAnimationFrame(() =>
      setValue(getComputedStyle(document.documentElement).getPropertyValue(name).trim()),
    );
    return () => cancelAnimationFrame(id);
  }, [name, t]);
  const isColor = value.startsWith("#");
  return (
    <div className="flex items-center gap-2 text-xs">
      {isColor && <span className="size-4 rounded-full border border-black/10" style={{ background: value }} />}
      <code className="font-mono">{name}</code>
      <span className="ml-auto font-mono text-ink-soft">{value || "…"}</span>
    </div>
  );
}
