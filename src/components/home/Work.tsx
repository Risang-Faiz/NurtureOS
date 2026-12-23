"use client";
/**
 * 04 · Work — featured projects as floating cards on the hill (ref 10), stitched
 * together by one iridescent thread with a ring at each card (refs 3 / 5).
 *
 * - Cards zig-zag down the slope (left, right, left…); on phones they stack
 *   and the thread runs down the left edge.
 * - Hover / focus: the card lifts, its cover eases in, and the WebGL grass
 *   around its bottom edge bends away (engine/grass-push.ts).
 * - Click: the project page (/work/[slug]), through the cloud-slice transition;
 *   the card's picture flies through the clouds onto the project's cover.
 * - Cards rise out of the grass once as they come into view.
 */
import Image from "next/image";
import { useEffect, useRef } from "react";
import { Emphasis } from "@/components/Emphasis";
import { TransitionLink } from "@/components/TransitionLink";
import { copy } from "@/content/copy";
import type { Project } from "@/content/types";
import { IridescentThread } from "@/effects/IridescentThread";
import { Sparkle } from "@/effects/Sparkle";
import { grassPush } from "@/engine/grass-push";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { onArrival } from "@/lib/arrival";
import { skipOptimizer } from "@/lib/images";
import { gsap } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

const chapter = HOME_CHAPTERS[4];

export type WorkCard = Pick<Project, "slug" | "title" | "year" | "role" | "tags" | "summary" | "cover">;

/**
 * One project, as a print pinned to the hill: the cover is framed inside a
 * warm paper card, the card sits a degree off-straight (hand-placed, ref 14)
 * and settles straight on hover, the round arrow turns toward you.
 */
function ProjectCard({ project, index }: { project: WorkCard; index: number }) {
  const left = index % 2 === 0;
  const number = String(index + 1).padStart(2, "0");
  const tilt = left ? -1.3 : 1.5;

  return (
    <li
      data-work-card
      className={`relative w-full pl-12 md:w-[52%] md:pl-0 ${left ? "md:mr-auto md:ml-[3%]" : "md:mr-[3%] md:ml-auto"}`}
    >
      {/* Where the thread stitches this card (inner edge, upper third). */}
      <span
        data-thread-anchor
        aria-hidden
        className={`absolute top-10 left-[1.4rem] size-1 md:top-[32%] ${left ? "md:left-auto md:-right-20" : "md:-left-20"}`}
      />
      <div className="drift" style={{ animationDelay: `${-index * 1.7}s` }}>
        <TransitionLink
          href={`/work/${project.slug}`}
          transitionLabel={project.title}
          flyFrom="[data-fly-source] img"
          onPointerEnter={(e) => grassPush.set(e.currentTarget)}
          onPointerLeave={(e) => grassPush.clear(e.currentTarget)}
          onFocus={(e) => grassPush.set(e.currentTarget)}
          onBlur={(e) => grassPush.clear(e.currentTarget)}
          style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}
          className="group relative block rotate-[var(--tilt)] rounded-[2rem] border border-white/80 bg-[#fbf9f4]/92 p-2.5 text-ink shadow-card backdrop-blur-md transition duration-700 ease-soft hover:-translate-y-2 hover:rotate-0 hover:shadow-lift focus-visible:-translate-y-2 focus-visible:rotate-0 focus-visible:shadow-lift md:p-3"
        >
          {/* Framed cover */}
          <div data-fly-source className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-sky-100">
            <Image
              src={project.cover.url}
              alt={project.cover.alt}
              width={project.cover.width}
              height={project.cover.height}
              unoptimized={skipOptimizer(project.cover.url)}
              sizes="(min-width: 768px) 52vw, 100vw"
              className="h-full w-full object-cover transition duration-[1.2s] ease-soft group-hover:scale-[1.04]"
            />
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-transparent" />
            <span className="meta-label absolute top-4 left-5 text-white tabular-nums drop-shadow-[0_1px_6px_rgb(0_0_0/0.35)]">
              {number} — {project.year}
            </span>
            <Sparkle
              size={14}
              delay={index * 0.6}
              className="absolute top-4 right-5 text-white drop-shadow-[0_0_6px_rgb(255_255_255/0.6)]"
            />
          </div>

          {/* Caption, like the back of a print */}
          <div className="px-3 pt-5 pb-3 md:px-4 md:pt-6 md:pb-4">
            <div className="flex items-start justify-between gap-5">
              <div className="min-w-0">
                <p className="meta-label text-ink-soft">{project.role}</p>
                <h3 className="mt-2 text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[0.95] font-semibold tracking-[-0.035em]">
                  {project.title}
                </h3>
              </div>
              <span
                aria-hidden
                className="mt-1 grid size-12 shrink-0 place-items-center rounded-full bg-ink text-white transition duration-500 ease-soft group-hover:-rotate-45 group-hover:bg-sky-900 md:size-14"
              >
                <svg viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </span>
            </div>
            <p className="mt-4 max-w-lg text-[1.02rem] leading-relaxed text-ink-soft">{project.summary}</p>
            {project.tags.length > 0 && (
              <p className="serif-accent mt-4 text-base text-ink-soft">
                {project.tags.map((t, i) => (
                  <span key={t}>
                    {i > 0 && <span className="mx-2 text-sun-600 not-italic">✦</span>}
                    {t}
                  </span>
                ))}
              </p>
            )}
            <span className="sr-only">{copy.work.view}</span>
          </div>
        </TransitionLink>
      </div>
    </li>
  );
}

export function Work({ projects }: { projects: WorkCard[] }) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {}, list);
    // Landing here directly (/#work): rise as the arrival clouds open, not behind them.
    const off = onArrival(() =>
      ctx.add(() => {
        gsap.utils.toArray<HTMLElement>("[data-work-card]").forEach((card) => {
          gsap.from(card, {
            y: 110,
            opacity: 0,
            duration: 1.3,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: card, start: "top 88%", once: true },
          });
        });
      }),
    );
    return () => {
      off();
      ctx.revert();
    };
  }, [projects]);

  return (
    <SkySection
      id={chapter.id}
      world={chapter.world}
      aria-labelledby="work-title"
      className="relative px-4 pt-[14svh] pb-[24svh] md:px-12"
    >
      <header className="mx-auto max-w-6xl text-[var(--on-sky)]">
        <p className="meta-label opacity-80">
          {chapter.number} / {chapter.title}
        </p>
        <h2 id="work-title" className="text-headline mt-3 font-semibold drop-shadow-[0_1px_14px_rgb(10_42_143/0.25)]">
          <Emphasis text={copy.work.title} />
        </h2>
        <p className="mt-4 max-w-md text-lg leading-snug drop-shadow-[0_1px_10px_rgb(15_26_43/0.3)]">{copy.work.intro}</p>
      </header>

      {projects.length === 0 ? (
        <div className="frost-card mx-auto mt-16 max-w-xl p-7 text-ink md:mt-20 md:p-9">
          <p className="text-2xl font-semibold tracking-tight">
            <Emphasis text={copy.work.emptyTitle} />
          </p>
          <p className="mt-2 text-ink-soft">{copy.work.emptyLead}</p>
        </div>
      ) : (
        <div className="relative mx-auto mt-16 max-w-6xl md:mt-20">
          <IridescentThread containerRef={listRef} labels={projects.map((_, i) => String(i + 1).padStart(2, "0"))} />
          <ol ref={listRef} className="relative flex flex-col gap-16 md:gap-28">
            {projects.map((p, i) => (
              <ProjectCard key={p.slug} project={p} index={i} />
            ))}
          </ol>
        </div>
      )}
    </SkySection>
  );
}
