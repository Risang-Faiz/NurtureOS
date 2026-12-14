/**
 * /work/[slug] — one shared template for every project:
 * dither cover reveal (ref 12) → the problem → my role → process (+ gallery)
 * → result → links → "next project".
 *
 * Three sky moments (engine/schedule.ts PROJECT_WORLD): title in open
 * afternoon sky, the story on a paper sheet over the grass, and golden light
 * at "next up". Every word and picture comes from the content layer.
 */
import Image from "next/image";
import { Emphasis } from "@/components/Emphasis";
import { GlassPill } from "@/components/GlassPill";
import { Markdown } from "@/components/Markdown";
import { TransitionLink } from "@/components/TransitionLink";
import { copy } from "@/content/copy";
import type { ImageAsset, Project } from "@/content/types";
import { DitherCover } from "@/effects/DitherCover";
import { Sparkle } from "@/effects/Sparkle";
import { PROJECT_WORLD } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { skipOptimizer } from "@/lib/images";
import { projectChapters } from "./story";

const Arrow = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

function Gallery({ images }: { images: ImageAsset[] }) {
  if (images.length === 0) return null;
  return (
    <div className="grid gap-5 md:grid-cols-2 md:gap-7">
      <p className="meta-label text-ink-soft md:col-span-2">{copy.project.process}</p>
      {images.map((img, i) => (
        <figure key={img.url + i} className={images.length % 2 === 1 && i === 0 ? "md:col-span-2" : ""}>
          <div className="overflow-hidden rounded-[1.5rem] bg-sky-100 shadow-card">
            <Image
              src={img.url}
              alt={img.alt}
              width={img.width}
              height={img.height}
              unoptimized={skipOptimizer(img.url)}
              sizes={images.length % 2 === 1 && i === 0 ? "(min-width: 1280px) 1100px, 92vw" : "(min-width: 768px) 46vw, 92vw"}
              className="h-auto w-full"
            />
          </div>
          {img.caption && <figcaption className="serif-accent mt-3 px-1 text-base text-ink-soft">{img.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

export function ProjectView({
  project,
  position,
  total,
  next,
  contactEmail,
}: {
  project: Project;
  /** 1-based place in the owner's order. */
  position: number;
  total: number;
  next: Pick<Project, "slug" | "title" | "year" | "role" | "cover"> | null;
  contactEmail: string;
}) {
  const { intro, chapters, processAt } = projectChapters(project);
  const facts = [
    { label: copy.project.client, value: project.client },
    { label: copy.project.timeline, value: project.timeline },
    { label: copy.project.team, value: project.team },
  ].filter((f) => f.value.trim());

  return (
    <main>
      {/* ── Title in open sky + the cover reveal ───────────────────────── */}
      <SkySection
        world={PROJECT_WORLD.top}
        aria-labelledby="project-title"
        className="relative px-4 pt-5 pb-[8svh] text-[var(--on-sky)] md:px-12 md:pt-8"
      >
        <nav aria-label="Project" className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <GlassPill
            plain={
              <TransitionLink
                href="/#work"
                transitionLabel={copy.project.back}
                className="group inline-flex items-center gap-2 rounded-pill border border-white/60 bg-white/80 px-4 py-2 text-sm font-semibold text-ink shadow-card backdrop-blur-md transition duration-500 ease-soft hover:-translate-y-0.5 hover:bg-white"
              >
                <Arrow className="size-4 rotate-180 transition duration-500 ease-soft group-hover:-translate-x-0.5" />
                {copy.project.back}
              </TransitionLink>
            }
            face={
              <TransitionLink
                href="/#work"
                transitionLabel={copy.project.back}
                className="glisse-pill-face group inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"
              >
                <Arrow className="size-4 rotate-180 transition duration-500 ease-soft group-hover:-translate-x-0.5" />
                {copy.project.back}
              </TransitionLink>
            }
          />
          <p className="meta-label tabular-nums opacity-85">{copy.project.position(position, total)}</p>
        </nav>

        <header className="mx-auto mt-[11svh] max-w-6xl">
          <p className="meta-label tabular-nums opacity-85">
            {project.year} — {project.role}
          </p>
          <h1
            id="project-title"
            className="mt-4 text-[clamp(3rem,9vw,8.5rem)] leading-[0.9] font-semibold tracking-[-0.045em] text-balance drop-shadow-[0_2px_30px_rgb(10_42_143/0.3)] [text-shadow:0_1px_16px_rgb(10_42_143/0.45)]"
          >
            <Emphasis text={project.title} />
          </h1>
          <div className="mt-8 grid gap-6 md:mt-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-10">
            <p className="max-w-2xl text-xl leading-snug drop-shadow-[0_1px_12px_rgb(10_42_143/0.35)] md:text-2xl">
              {project.summary}
            </p>
            <dl className="frost-card grid grid-cols-2 gap-x-5 gap-y-4 p-5 text-ink md:p-6">
              <div>
                <dt className="meta-label text-ink-soft">{copy.project.year}</dt>
                <dd className="mt-1 font-semibold tabular-nums">{project.year}</dd>
              </div>
              <div>
                <dt className="meta-label text-ink-soft">{copy.project.role}</dt>
                <dd className="mt-1 font-semibold">{project.role}</dd>
              </div>
              {facts.map((f) => (
                <div key={f.label} className={facts.length === 3 && f.label === copy.project.team ? "col-span-2" : ""}>
                  <dt className="meta-label text-ink-soft">{f.label}</dt>
                  <dd className="mt-1 font-semibold">{f.value}</dd>
                </div>
              ))}
              {project.tags.length > 0 && (
                <div className="col-span-2">
                  <dt className="meta-label text-ink-soft">{copy.project.tags}</dt>
                  <dd className="serif-accent mt-1 text-lg">
                    {project.tags.map((t, i) => (
                      <span key={t}>
                        {i > 0 && <span className="mx-2 text-sun-600 not-italic">✦</span>}
                        {t}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </header>

        <figure className="relative mx-auto mt-12 max-w-6xl md:mt-16">
          <div className="rounded-[2.25rem] border border-white/80 bg-[#fbf9f4]/92 p-2.5 shadow-lift backdrop-blur-md md:p-3">
            <DitherCover image={project.cover} preload flightTarget className="aspect-[4/3] rounded-[1.75rem] md:aspect-[16/9]" />
          </div>
          {project.cover.caption && (
            <figcaption className="serif-accent mt-3 px-2 text-lg drop-shadow-[0_1px_10px_rgb(10_42_143/0.35)]">
              {project.cover.caption}
            </figcaption>
          )}
          <Sparkle size={20} delay={0.4} className="absolute -top-3 right-8 text-white drop-shadow-[0_0_8px_rgb(255_255_255/0.7)]" />
        </figure>
      </SkySection>

      {/* ── The story, on a paper sheet laid on the grass ──────────────── */}
      <SkySection world={PROJECT_WORLD.story} aria-label={copy.project.story} className="px-3 py-[6svh] md:px-12">
        <article className="mx-auto max-w-6xl rounded-[2.5rem] border border-white/80 bg-[#fbf9f4]/95 px-6 py-12 text-ink shadow-lift backdrop-blur-md md:px-14 md:py-20">
          {intro && <Markdown className="mb-14 max-w-2xl text-lg md:mb-20 md:text-xl">{intro}</Markdown>}

          <div className="space-y-16 md:space-y-24">
            {chapters.map((c, i) => (
              <div key={i} className="space-y-16 md:space-y-24">
                <section className="grid gap-4 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:gap-12">
                  <div className="md:sticky md:top-24 md:self-start">
                    <p className="meta-label text-ink-soft tabular-nums">{String(i + 1).padStart(2, "0")}</p>
                    <h2 className="mt-2 text-[clamp(1.9rem,3.2vw,2.8rem)] leading-[1] font-semibold tracking-[-0.03em]">
                      <Emphasis text={c.heading} />
                    </h2>
                  </div>
                  {c.body && <Markdown className="max-w-2xl text-[1.06rem] md:text-lg">{c.body}</Markdown>}
                </section>
                {i === processAt && <Gallery images={project.gallery} />}
              </div>
            ))}
            {processAt === -1 && <Gallery images={project.gallery} />}
          </div>

          {project.links.length > 0 && (
            <div className="mt-16 border-t border-ink/10 pt-10 md:mt-24">
              <p className="meta-label text-ink-soft">{copy.project.links}</p>
              <ul className="mt-4 flex flex-wrap gap-3">
                {project.links.map((l) => (
                  <li key={l.url}>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2 rounded-pill bg-ink px-5 py-2.5 font-semibold text-white transition duration-500 ease-soft hover:-translate-y-0.5 hover:bg-sky-900"
                    >
                      {l.label}
                      <Arrow className="size-4 -rotate-45 transition duration-500 ease-soft group-hover:rotate-0" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      </SkySection>

      {/* ── Next up, in golden light ───────────────────────────────────── */}
      <SkySection world={PROJECT_WORLD.next} aria-label={copy.project.next} className="px-4 pt-[10svh] pb-8 text-[var(--on-sky)] md:px-12">
        {next && (
          <TransitionLink href={`/work/${next.slug}`} transitionLabel={next.title} className="group mx-auto block max-w-6xl">
            <p className="meta-label opacity-85">
              {copy.project.next} · {next.year}
            </p>
            <div className="mt-3 flex items-end justify-between gap-6">
              <p className="text-[clamp(2.8rem,8vw,7.5rem)] leading-[0.9] font-semibold tracking-[-0.045em] drop-shadow-[0_2px_30px_rgb(51_64_127/0.35)] transition duration-700 ease-soft group-hover:translate-x-2">
                <Emphasis text={next.title} />
              </p>
              <span className="mb-2 grid size-14 shrink-0 place-items-center rounded-full bg-white text-ink shadow-card transition duration-500 ease-soft group-hover:-rotate-45 md:size-20">
                <Arrow className="size-6" />
              </span>
            </div>
            <div className="relative mt-8 h-[26svh] overflow-hidden rounded-[2rem] border border-white/70 shadow-lift md:h-[34svh]">
              <Image
                src={next.cover.url}
                alt={next.cover.alt}
                fill
                unoptimized={skipOptimizer(next.cover.url)}
                sizes="(min-width: 1280px) 1150px, 92vw"
                className="object-cover transition duration-[1.2s] ease-soft group-hover:scale-[1.04]"
              />
            </div>
          </TransitionLink>
        )}

        <footer className="mx-auto mt-14 flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm font-semibold">
          <TransitionLink href="/#work" transitionLabel={copy.project.back} className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline">
            <Arrow className="size-4 rotate-180" />
            {copy.project.allWork}
          </TransitionLink>
          <a href={`mailto:${contactEmail}`} className="inline-flex min-h-11 items-center gap-2 underline-offset-4 hover:underline">
            <Sparkle size={12} className="text-sun-400" />
            {copy.project.hello}
          </a>
        </footer>
      </SkySection>
    </main>
  );
}
