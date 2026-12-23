"use client";
/**
 * CloudSliceTransition — page changes through a wall of sliced cloud (ref 2).
 *
 * How it works:
 * - One fixed overlay holds N vertical strips. Every strip shows the same
 *   cloud picture (CSS gradients tinted by the live --sky-* colours), shifted
 *   so together they form one image, exactly like the sliced cloud bank.
 * - go(href): the strips slide in from above and below (alternating, from the
 *   middle out) until the screen is covered → the route changes underneath →
 *   once the new pathname has rendered, we jump to the top (or to #hash), let
 *   the sky engine re-measure, and the strips slide away in the other
 *   direction. The destination's name is shown on the cloud while covered.
 * - A safety timer opens the clouds anyway if the new page is slow.
 * - Flight (a Work card -> its project page): go(href, label, fromEl) also
 *   lifts the card's picture into a "flyer" above the clouds. While the strips
 *   close it glides to the middle of the screen; once the new page is there
 *   it glides onto the element marked [data-flight-target] (the project
 *   cover) as the strips open, then fades, and the cover's dither assembly
 *   picks up from that exact spot. Only the picture stays visible through the
 *   clouds, so the brief's cloud-slice transition is kept.
 * - Same-page links (/#work while on /) just scroll, no clouds.
 * - Reduced motion: plain navigation, no overlay.
 * - Modifier-clicks / new tabs are left to the browser (see TransitionLink).
 *
 * The same wall of cloud also covers the very first load: while <html
 * data-arriving> is set, CSS shows the strips and the note in Arrival.tsx, and
 * CSS slides them away with the motion of open() below (--edge / --away), so
 * the arrival stays smooth even while the browser is busy. The overlay comes
 * before the page in the HTML, so the page never peeks through.
 *
 * Also marks <html data-opened> after the first route change, so the home
 * page's greeting doesn't replay when you come back to it.
 */
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  startTransition,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { useSmoothScroll } from "@/lib/motion/SmoothScroll";
import { Arrival, ArrivalNote } from "./Arrival";
import { Sparkle } from "./Sparkle";

type TransitionApi = { go: (href: string, label?: string, flyFrom?: HTMLElement | null) => void };

const TransitionContext = createContext<TransitionApi>({ go: () => {} });

export function usePageTransition() {
  return useContext(TransitionContext);
}

const STRIPS = 8;
const SAFETY_MS = 5000;

/** Where a strip goes when the clouds part, in % of its height: up, down, up… */
const away = (i: number) => (i % 2 ? 104 : -104);

const markOpened = () => {
  document.documentElement.dataset.opened = "";
};

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/** Reads the pathname in its own Suspense leaf (dynamic routes suspend it while prerendering). */
function RouteWatcher({ onChange }: { onChange: (pathname: string) => void }) {
  const pathname = usePathname();
  useEffect(() => onChange(pathname), [pathname, onChange]);
  return null;
}

export function CloudSliceTransition({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { scrollTo } = useSmoothScroll();
  const overlayRef = useRef<HTMLDivElement>(null);
  const pending = useRef<{ path: string; hash: string } | null>(null);
  const firstPath = useRef<string | null>(null);
  const safety = useRef(0);
  const [label, setLabel] = useState("");
  const flyerRef = useRef<HTMLDivElement>(null);
  const flyImgRef = useRef<HTMLImageElement>(null);
  const flying = useRef(false);

  const strips = () => gsap.utils.toArray<HTMLElement>("[data-cloud-strip]", overlayRef.current);

  /** The card's picture lifts off and glides to the middle while the clouds close. */
  const takeOff = useCallback((from: HTMLElement) => {
    const fly = flyerRef.current;
    const pic = flyImgRef.current;
    const img = from instanceof HTMLImageElement ? from : from.querySelector("img");
    if (!fly || !pic || !img) return;
    const frame = img.closest<HTMLElement>("[data-fly-source]") ?? img;
    const r = frame.getBoundingClientRect();
    pic.src = img.currentSrc || img.src;
    flying.current = true;
    overlayRef.current?.setAttribute("data-flight", "");
    gsap.killTweensOf(fly);
    gsap.set(fly, {
      display: "block",
      x: r.left,
      y: r.top,
      width: r.width,
      height: r.height,
      borderRadius: getComputedStyle(frame).borderTopLeftRadius,
      opacity: 1,
    });
    const w = Math.min(window.innerWidth * 0.62, 980);
    const h = (w * 9) / 16;
    gsap.to(fly, {
      x: (window.innerWidth - w) / 2,
      y: (window.innerHeight - h) / 2 - window.innerHeight * 0.05,
      width: w,
      height: h,
      duration: 0.9,
      ease: "power3.inOut",
    });
  }, []);

  /** On the new page: the picture settles onto the cover, then hands over to it. */
  const land = useCallback(() => {
    const fly = flyerRef.current;
    if (!flying.current || !fly) return;
    flying.current = false;
    const done = () => {
      gsap.set(fly, { display: "none" });
      overlayRef.current?.removeAttribute("data-flight");
    };
    const fade = () => gsap.to(fly, { opacity: 0, duration: 0.55, delay: 0.1, ease: "power1.out", onComplete: done });
    const target = document.querySelector<HTMLElement>("[data-flight-target]");
    const t = target?.getBoundingClientRect();
    if (!target || !t) {
      fade();
      return;
    }
    gsap.to(fly, {
      x: t.left,
      y: t.top,
      width: t.width,
      height: t.height,
      borderRadius: getComputedStyle(target).borderTopLeftRadius,
      duration: 0.95,
      ease: "power3.inOut",
      onComplete: fade,
    });
  }, []);

  const open = useCallback(async () => {
    const target = pending.current;
    if (!target) return;
    pending.current = null;
    window.clearTimeout(safety.current);

    // Let the new page paint, then land where the link pointed.
    await nextFrame();
    await nextFrame();
    const el = target.hash ? document.getElementById(decodeURIComponent(target.hash.slice(1))) : null;
    scrollTo(el ?? 0, { immediate: true });
    ScrollTrigger.refresh();
    await nextFrame();

    const overlay = overlayRef.current;
    if (overlay) overlay.dataset.state = "leaving";
    land();
    gsap.to(strips(), {
      yPercent: away,
      duration: 0.95,
      ease: "power3.inOut",
      stagger: { each: 0.045, from: "edges" },
      onComplete: () => {
        if (overlay) delete overlay.dataset.state;
        setLabel("");
      },
    });
  }, [land, scrollTo]);

  const onRoute = useCallback(
    (pathname: string) => {
      if (firstPath.current === null) firstPath.current = pathname;
      else if (pathname !== firstPath.current) markOpened();
      if (pending.current && pathname === pending.current.path) void open();
    },
    [open],
  );

  const go = useCallback(
    (href: string, name?: string, flyFrom?: HTMLElement | null) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        window.location.assign(url.href);
        return;
      }
      if (url.pathname === window.location.pathname) {
        scrollTo(url.hash || 0);
        return;
      }
      markOpened();
      const dest = url.pathname + url.search + url.hash;
      const overlay = overlayRef.current;
      if (prefersReducedMotion() || !overlay) {
        router.push(dest);
        return;
      }
      if (pending.current) return; // already travelling
      document.documentElement.removeAttribute("data-arriving"); // the strips are GSAP's from here on

      pending.current = { path: url.pathname, hash: url.hash };
      setLabel(name ?? "");
      overlay.dataset.state = "busy";
      if (flyFrom) takeOff(flyFrom);
      gsap.killTweensOf(strips());
      gsap.fromTo(
        strips(),
        { yPercent: (i: number) => (i % 2 ? -104 : 104) },
        {
          yPercent: 0,
          duration: 0.75,
          ease: "power3.inOut",
          stagger: { each: 0.045, from: "center" },
          onComplete: () => {
            startTransition(() => router.push(dest, { scroll: false }));
            safety.current = window.setTimeout(() => void open(), SAFETY_MS);
          },
        },
      );
    },
    [open, router, scrollTo, takeOff],
  );

  useEffect(() => () => window.clearTimeout(safety.current), []);

  const api = useMemo(() => ({ go }), [go]);

  return (
    <TransitionContext.Provider value={api}>
      <Arrival />
      <div
        ref={overlayRef}
        aria-hidden
        className="cloud-slice group invisible pointer-events-none fixed inset-0 z-[70] flex overflow-hidden data-[state=busy]:pointer-events-auto data-[state=busy]:visible data-[state=leaving]:visible"
      >
        {Array.from({ length: STRIPS }, (_, i) => (
          <div
            key={i}
            data-cloud-strip
            className="relative h-full flex-1 overflow-hidden"
            style={{ "--away": `${away(i)}%`, "--edge": Math.min(i, STRIPS - 1 - i) } as CSSProperties}
          >
            <div
              className="cloud-slice-picture absolute inset-y-0"
              style={{ width: `${STRIPS * 100}%`, left: `${-i * 100}%` }}
            />
          </div>
        ))}
        <ArrivalNote />
        {label && (
          <p className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 group-data-[flight]:top-[86%] items-center justify-center gap-3 text-sky-900 opacity-0 transition-opacity duration-300 group-data-[state=busy]:opacity-100 group-data-[state=busy]:delay-500">
            <Sparkle size={14} className="text-sun-600" />
            <span className="meta-label">{label}</span>
            <Sparkle size={14} delay={0.8} className="text-sun-600" />
          </p>
        )}
      </div>
      {/* The flying picture (Work card -> project cover), above the clouds. */}
      <div ref={flyerRef} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[71] overflow-hidden shadow-lift" style={{ display: "none" }}>
        {/* A plain img on purpose: it reuses the card's already-loaded file (currentSrc). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={flyImgRef} alt="" className="h-full w-full object-cover" />
      </div>
      {children}
      <Suspense fallback={null}>
        <RouteWatcher onChange={onRoute} />
      </Suspense>
    </TransitionContext.Provider>
  );
}
