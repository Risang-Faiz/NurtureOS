/**
 * /work/[slug] — a project page. Published projects are prerendered at build
 * (generateStaticParams); a project added later from /admin renders on its
 * first visit and is cached after that. Unknown or unpublished slugs → 404.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectView } from "@/components/project/ProjectView";
import { getNextProject, getProfile, getProject, getProjects } from "@/content";
import { PROJECT_WORLD } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";

export async function generateStaticParams() {
  const projects = await getProjects();
  // Cache Components needs at least one entry; "none" simply 404s.
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: "Not found" };
  const description = project.seoDescription || project.summary;
  return {
    title: project.title,
    description,
    openGraph: {
      type: "article",
      title: project.title,
      description,
      images: [{ url: project.cover.url, width: project.cover.width, height: project.cover.height, alt: project.cover.alt }],
    },
  };
}

async function Project({ params }: Pick<PageProps<"/work/[slug]">, "params">) {
  const { slug } = await params;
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

export default function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  return (
    <Suspense
      fallback={<SkySection world={PROJECT_WORLD.top} aria-hidden className="h-[100svh]" />}
    >
      <Project params={params} />
    </Suspense>
  );
}
