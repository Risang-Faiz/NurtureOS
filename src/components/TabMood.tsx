"use client";
/**
 * TabMood — small touches around the page itself:
 * - The browser-tab icon follows the time of day: a sun on a blue sky in the
 *   morning, a warmer sky and sun towards sunset, a star on navy at night.
 *   Drawn as an SVG in the browser and never stored; only redrawn when the
 *   time of day moves to another phase.
 * - When the visitor switches to another tab, the tab title says what the hill
 *   is doing ("golden hour on the hill · Polaris"); it comes back when they
 *   return. Search engines only ever see the page's real title.
 * - A short hello in the browser console for people who open DevTools.
 * Every word comes from the content layer (copy.ts).
 */
import { useEffect } from "react";
import { copy } from "@/content/copy";
import { onWorld } from "@/engine/world-store";
import { SITE_NAME } from "@/lib/site-url";

type Phase = keyof typeof copy.tab.away;

function phaseOf(t: number): Phase {
  if (t < 0.18) return "morning";
  if (t < 0.38) return "noon";
  if (t < 0.6) return "afternoon";
  if (t < 0.74) return "golden";
  if (t < 0.88) return "sunset";
  return "night";
}

const ICONS: Record<Phase, { sky: string; ground: string; mark: "sun" | "star"; color: string }> = {
  morning: { sky: "#2f6bff", ground: "#9bd6ff", mark: "sun", color: "#fff6c9" },
  noon: { sky: "#1f5cf0", ground: "#7fc4ff", mark: "sun", color: "#ffffff" },
  afternoon: { sky: "#3d6fe6", ground: "#bcd9ff", mark: "sun", color: "#ffe9a8" },
  golden: { sky: "#5b63c9", ground: "#ffc58a", mark: "sun", color: "#ffd27a" },
  sunset: { sky: "#4a3f8f", ground: "#ff9c7a", mark: "sun", color: "#ffb36b" },
  night: { sky: "#0b2430", ground: "#12313d", mark: "star", color: "#ffffff" },
};

function iconUrl(p: Phase) {
  const i = ICONS[p];
  const mark =
    i.mark === "sun"
      ? `<circle cx="32" cy="30" r="12" fill="${i.color}"/>`
      : `<path d="M32 12 L35.5 28.5 L52 32 L35.5 35.5 L32 52 L28.5 35.5 L12 32 L28.5 28.5 Z" fill="${i.color}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${i.sky}"/><stop offset="1" stop-color="${i.ground}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/>${mark}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

let greeted = false;

export function TabMood({ email }: { email: string }) {
  useEffect(() => {
    // Console hello, once per visit.
    if (!greeted) {
      greeted = true;
      console.log(`%c${copy.consoleHello.title}%c\n${copy.consoleHello.body(email)}`, "font: 600 15px system-ui; color: #2f6bff", "font: 13px system-ui; color: inherit");
    }

    const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
    const original = links.map((l) => ({ href: l.href, type: l.type }));
    let shortcut: HTMLLinkElement | null = null;
    if (links.length === 0) {
      shortcut = document.createElement("link");
      shortcut.rel = "icon";
      document.head.appendChild(shortcut);
      links.push(shortcut);
    }

    let phase: Phase | null = null;
    const off = onWorld((w) => {
      const next = phaseOf(w.t);
      if (next === phase) return;
      phase = next;
      const url = iconUrl(next);
      for (const l of links) {
        l.type = "image/svg+xml";
        l.href = url;
      }
    });

    let realTitle = "";
    const onVisibility = () => {
      if (document.hidden) {
        realTitle = document.title;
        document.title = copy.tab.title(copy.tab.away[phase ?? "afternoon"], SITE_NAME);
      } else if (realTitle) {
        document.title = realTitle;
        realTitle = "";
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      off();
      document.removeEventListener("visibilitychange", onVisibility);
      if (realTitle) document.title = realTitle;
      links.forEach((l, i) => {
        if (!original[i]) return;
        l.href = original[i].href;
        l.type = original[i].type;
      });
      shortcut?.remove();
    };
  }, [email]);

  return null;
}
