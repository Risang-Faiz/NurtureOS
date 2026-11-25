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
 * - Same-page links (/#work while on /) just scroll, no clouds.
 * - Reduced motion: plain navigation, no overlay.
 * - Modifier-clicks / new tabs are left to the browser (see TransitionLink).
 *
 * Also marks <html data-opened> after the first route change, so the home
 * page's opening veil doesn't replay when you come back to it.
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
  type ReactNode,
} from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";
import { useSmoothScroll } from "@/lib/motion/SmoothScroll";
import { Sparkle } from "./Sparkle";

type TransitionApi = { go: (href: string, label?: string) => void };

const TransitionContext = createContext<TransitionApi>({ go: () => {} });

export function usePageTransition() {
  return useContext(TransitionContext);
}

const STRIPS = 8;
const SAFETY_MS = 5000;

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

  const strips = () => gsap.utils.toArray<HTMLElement>("[data-cloud-strip]", overlayRef.current);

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
    gsap.to(strips(), {
      yPercent: (i: number) => (i % 2 ? 104 : -104),
      duration: 0.95,
      ease: "power3.inOut",
      stagger: { each: 0.045, from: "edges" },
      onComplete: () => {
        if (overlay) delete overlay.dataset.state;
        setLabel("");
      },
    });
  }, [scrollTo]);

  const onRoute = useCallback(
    (pathname: string) => {
      if (firstPath.current === null) firstPath.current = pathname;
      else if (pathname !== firstPath.current) markOpened();
      if (pending.current && pathname === pending.current.path) void open();
    },
    [open],
  );

  const go = useCallback(
    (href: string, name?: string) => {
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

      pending.current = { path: url.pathname, hash: url.hash };
      setLabel(name ?? "");
      overlay.dataset.state = "busy";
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
    [open, router, scrollTo],
  );

  useEffect(() => () => window.clearTimeout(safety.current), []);

  const api = useMemo(() => ({ go }), [go]);

  return (
    <TransitionContext.Provider value={api}>
      {children}
      <Suspense fallback={null}>
        <RouteWatcher onChange={onRoute} />
      </Suspense>
      <div
        ref={overlayRef}
        aria-hidden
        className="cloud-slice group invisible pointer-events-none fixed inset-0 z-[70] flex overflow-hidden data-[state=busy]:pointer-events-auto data-[state=busy]:visible data-[state=leaving]:visible"
      >
        {Array.from({ length: STRIPS }, (_, i) => (
          <div key={i} data-cloud-strip className="relative h-full flex-1 overflow-hidden">
            <div
              className="cloud-slice-picture absolute inset-y-0"
              style={{ width: `${STRIPS * 100}%`, left: `${-i * 100}%` }}
            />
          </div>
        ))}
        {label && (
          <p className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center gap-3 text-sky-900 opacity-0 transition-opacity duration-300 group-data-[state=busy]:opacity-100 group-data-[state=busy]:delay-500">
            <Sparkle size={14} className="text-sun-600" />
            <span className="meta-label">{label}</span>
            <Sparkle size={14} delay={0.8} className="text-sun-600" />
          </p>
        )}
      </div>
    </TransitionContext.Provider>
  );
}
