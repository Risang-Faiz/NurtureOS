"use client";
/**
 * Arrival — the words and stars on the clouds while the site gets ready on a
 * first visit or refresh, and the moment they part.
 *
 * How it works:
 * - It sits inside the page-transition overlay (CloudSliceTransition), so the
 *   arrival and the page changes share one wall of cloud. CSS shows it only
 *   while <html data-arriving> is set, before React has even started.
 * - Five stars, one per finished stage (lib/arrival.ts): fonts, the hill's
 *   code, its shaders, a few smooth frames, the pictures on the first screen.
 *   Nothing is estimated: a star lights when that thing has happened.
 * - All five lit and at least ARRIVAL_MIN_MS passed → open. The hard limit is
 *   a timer in the inline script, so it holds even if this file never loads.
 * - While covered, <main> is inert (no keyboard or screen-reader focus) and a
 *   short status is announced instead.
 * - Right before opening, a link like /#work is placed again: fonts and the
 *   returning scrollbar can have moved the page a little.
 * - Afterwards, when the browser is idle, pictures further down are fetched so
 *   they are there before the visitor is (not on data saver).
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { copy } from "@/content/copy";
import { arrival, ARRIVAL_STAGES } from "@/lib/arrival";
import { ARRIVAL_MIN_MS } from "@/lib/arrival-script";
import { ScrollTrigger } from "@/lib/motion/gsap";
import { useSmoothScroll } from "@/lib/motion/SmoothScroll";
import { Sparkle } from "./Sparkle";

/** Pictures that are (partly) on screen right now, loaded and decoded. */
async function firstPictures() {
  await document.fonts.ready; // text sizes decide what is on screen
  const onScreen = Array.from(document.images).filter((img) => {
    const r = img.getBoundingClientRect();
    return img.src && r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  });
  await Promise.all(onScreen.map((img) => img.decode().catch(() => undefined)));
}

/** Fetch the lazy pictures now, one after the other, in page order. */
async function fetchTheRest(cancelled: () => boolean) {
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saver) return;
  for (const img of document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')) {
    if (cancelled()) return;
    img.loading = "eager";
    await img.decode().catch(() => undefined);
  }
}

export function ArrivalNote() {
  const lit = useSyncExternalStore(arrival.subscribe, arrival.count, () => 0);

  return (
    <div className="arrival-note">
      <p className="serif-accent text-2xl md:text-3xl">{copy.arrival.waiting}</p>
      <p className="mt-5 flex justify-center gap-4">
        {ARRIVAL_STAGES.map((stage, i) => (
          <span key={stage} className="arrival-star" data-star={i < lit ? "lit" : i === lit ? "next" : "later"}>
            <Sparkle size={16} />
          </span>
        ))}
      </p>
    </div>
  );
}

export function Arrival() {
  const { scrollTo } = useSmoothScroll();
  const [status, setStatus] = useState<string>(copy.arrival.status);

  useEffect(() => {
    if (document.documentElement.dataset.arriving !== "wait") return;
    const main = document.querySelector("main");
    let gone = false;
    let timer = 0;
    let idle = 0;

    main?.setAttribute("inert", "");
    void document.fonts.ready.then(() => arrival.done("fonts"));
    void firstPictures().then(() => arrival.done("pictures"));

    const check = () => {
      if (arrival.count() < ARRIVAL_STAGES.length || timer) return;
      const a = window.__arrival;
      const wait = Math.max(0, (a?.since ?? 0) + ARRIVAL_MIN_MS - performance.now());
      timer = window.setTimeout(() => a?.open(), wait);
    };
    const off = arrival.subscribe(check);
    check();

    // Released but still covered: the scrollbar is back, so settle the page now.
    const onReady = () => {
      main?.removeAttribute("inert");
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const el = nav?.type === "navigate" && window.location.hash ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null;
      if (el) scrollTo(el, { immediate: true });
      ScrollTrigger.refresh();
    };
    const onOpen = () => {
      setStatus(copy.arrival.ready);
      const rest = () => void fetchTheRest(() => gone);
      idle = window.setTimeout(() => {
        setStatus("");
        if ("requestIdleCallback" in window) window.requestIdleCallback(rest, { timeout: 3000 });
        else rest();
      }, 2000);
    };
    window.addEventListener("arrival:ready", onReady, { once: true });
    window.addEventListener("arrival:open", onOpen, { once: true });

    return () => {
      gone = true;
      off();
      window.clearTimeout(timer);
      window.clearTimeout(idle);
      window.removeEventListener("arrival:ready", onReady);
      window.removeEventListener("arrival:open", onOpen);
      main?.removeAttribute("inert");
    };
  }, [scrollTo]);

  return (
    <p role="status" className="arrival-status sr-only">
      {status}
    </p>
  );
}
