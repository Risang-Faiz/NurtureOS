"use client";
/**
 * Live clock in a given time zone ("21.14"), updated every 15 s.
 * Returns null during server render / before hydration, so pages stay static.
 */
import { useSyncExternalStore } from "react";

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    formatters.set(timeZone, f);
  }
  return f;
}

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
}

export type LocalClock = { text: string; hour: number };

const cache = new Map<string, LocalClock>();

export function useLocalClock(timeZone: string): LocalClock | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      const parts = formatter(timeZone).formatToParts(new Date());
      const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
      const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
      const text = `${hh}.${mm}`;
      // Same object while the minute is unchanged (stable snapshot).
      const prev = cache.get(timeZone);
      if (prev && prev.text === text) return prev;
      const next = { text, hour: Number(hh) };
      cache.set(timeZone, next);
      return next;
    },
    () => null,
  );
}

export function partOfDay(hour: number): "morning" | "afternoon" | "evening" {
  if (hour >= 4 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  return "evening";
}
