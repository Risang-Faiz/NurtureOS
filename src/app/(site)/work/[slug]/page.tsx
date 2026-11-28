/**
 * /work/[slug] — a project page. Published projects are prerendered at build
 * (generateStaticParams); a project added later from /admin renders on its
 * first visit and is cached after that. A slug the project used before (renamed
 * in /admin) redirects to the current one. Unknown or unpublished slugs → 404.
 */
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { ProjectView } from "@/components/project/ProjectView";
import { findMovedProject, getNextProject, getProfile, getProject, getProjects } from "@/content";
import { PROJECT_WORLD } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { SITE_NAME } from "@/lib/site-url";
import { plain } from "@/lib/text";

export async function generateStaticParams() {
  const projects = await getProjects();
  // Cache Components needs at least one entry; "none" simply 404s.
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: "Not found" };
  const title = plain(project.title);
  const description = plain(project.seoDescription || project.summary);
  // The share picture comes from ./opengraph-image.tsx.
  return {
    title,
    description,
    alternates: { canonical: `/work/${project.slug}` },
    openGraph: { type: "article", siteName: SITE_NAME, title, description },
  };
}

/**
 * Blocking on purpose (like the secret page): the slug is checked before
 * anything streams, so an unknown address gets a real 404 status (and an old
 * one a real 308 redirect) instead of a "not found" page sent with 200.
 * Published projects are still prerendered, so visiting them stays instant.
 */
export const instant = false;

async function Project({ slug }: { slug: string }) {
  const [project, all, next, profile] = await Promise.all([getProject(slug), getProjects(), getNextProject(slug), getProfile()]);
  if (!project) notFound();
  return (
    <ProjectView
      project={project}
      position={all.findIndex((p) => p.slug === slug) + 1}
      total={all.length}
      next={next}
      contactEmail={profile.contactEmail}
    />
  );
}

export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  // Awaited outside <Suspense> on purpose: the 404 / redirect is decided before streaming.
  const { slug } = await params;
  if (!(await getProject(slug))) {
    const moved = await findMovedProject(slug);
    if (moved) permanentRedirect(`/work/${moved}`);
    notFound();
  }
  return (
    <Suspense fallback={<SkySection world={PROJECT_WORLD.top} aria-hidden className="h-[100svh]" />}>
      <Project slug={slug} />
    </Suspense>
  );
}
