"use client";
/**
 * 04 · Work — featured projects as floating cards on the hill (ref 10), stitched
 * together by one iridescent thread with a ring at each card (refs 3 / 5).
 *
 * - Cards zig-zag down the slope (left, right, left…); on phones they stack
 *   and the thread runs down the left edge.
 * - Hover / focus: the card lifts, its cover eases in, and the WebGL grass
 *   around its bottom edge bends away (engine/grass-push.ts).
 * - Click: the project page (/work/[slug], built in Phase 3).
 * - Cards rise out of the grass once as they come into view.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Emphasis } from "@/components/Emphasis";
import { copy } from "@/content/copy";
import type { Project } from "@/content/types";
import { IridescentThread } from "@/effects/IridescentThread";
import { grassPush } from "@/engine/grass-push";
import { HOME_CHAPTERS } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { gsap } from "@/lib/motion/gsap";
import { prefersReducedMotion } from "@/lib/motion/reduced-motion";

const chapter = HOME_CHAPTERS[4];

export type WorkCard = Pick<Project, "slug" | "title" | "year" | "role" | "tags" | "summary" | "cover">;

/** Generated placeholders / SVGs skip the image optimizer. */
const unoptimized = (url: string) => url.startsWith("/placeholder/") || url.endsWith(".svg");

function ProjectCard({ project, index }: { project: WorkCard; index: number }) {
  const left = index % 2 === 0;
  const number = String(index + 1).padStart(2, "0");

  return (
    <li
      data-work-card
      className={`relative w-full pl-12 md:w-[58%] md:pl-0 ${left ? "md:mr-auto" : "md:ml-auto"}`}
    >
      {/* Where the thread stitches this card (inner edge, upper third). */}
      <span
        data-thread-anchor
        aria-hidden
        className={`absolute top-10 left-[1.4rem] size-1 md:top-[30%] ${left ? "md:left-auto md:-right-16" : "md:-left-16"}`}
      />
      <div className="drift" style={{ animationDelay: `${-index * 1.7}s` }}>
        <Link
          href={`/work/${project.slug}`}
          onPointerEnter={(e) => grassPush.set(e.currentTarget)}
          onPointerLeave={(e) => grassPush.clear(e.currentTarget)}
          onFocus={(e) => grassPush.set(e.currentTarget)}
          onBlur={(e) => grassPush.clear(e.currentTarget)}
          className="group frost-card block overflow-hidden transition duration-500 ease-soft hover:-translate-y-2 hover:shadow-lift focus-visible:-translate-y-2 focus-visible:shadow-lift"
        >
          <div className="relative aspect-[16/10] overflow-hidden">
            <Image
              src={project.cover.url}
              alt={project.cover.alt}
              width={project.cover.width}
              height={project.cover.height}
              unoptimized={unoptimized(project.cover.url)}
              sizes="(min-width: 768px) 58vw, 100vw"
              className="h-full w-full object-cover transition duration-700 ease-soft group-hover:scale-[1.035]"
            />
            <span className="meta-label absolute top-4 left-4 rounded-pill bg-white/85 px-3 py-1 text-ink tabular-nums">
              {project.year}
            </span>
          </div>
          <div className="p-5 md:p-7">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-2xl font-semibold tracking-tight text-ink md:text-3xl">{project.title}</h3>
              <span className="meta-label shrink-0 text-ink-soft tabular-nums">{number}</span>
            </div>
            <p className="mt-1 text-sm text-ink-soft">{project.role}</p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink">{project.summary}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <ul className="flex flex-wrap gap-1.5">
                {project.tags.map((t) => (
                  <li key={t} className="rounded-pill bg-ink/5 px-2.5 py-1 text-xs font-medium text-ink-soft">
                    {t}
                  </li>
                ))}
              </ul>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                {copy.work.view}
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className="size-4 transition duration-300 ease-soft group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </span>
            </div>
          </div>
        </Link>
      </div>
    </li>
  );
}

export function Work({ projects }: { projects: WorkCard[] }) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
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
    }, list);
    return () => ctx.revert();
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

      <div className="relative mx-auto mt-16 max-w-6xl md:mt-20">
        <IridescentThread containerRef={listRef} labels={projects.map((_, i) => String(i + 1).padStart(2, "0"))} />
        <ol ref={listRef} className="relative flex flex-col gap-16 md:gap-28">
          {projects.map((p, i) => (
            <ProjectCard key={p.slug} project={p} index={i} />
          ))}
        </ol>
      </div>
    </SkySection>
  );
}
