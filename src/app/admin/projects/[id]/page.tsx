import { notFound } from "next/navigation";
import { getProjectById } from "../../queries";
import { ProjectForm } from "../ProjectForm";

/** Fresh owner-only data on every request; navigations wait for it. */
export const instant = false;

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  const row = await getProjectById(Number(id));
  if (!row) notFound();

  return (
    <ProjectForm
      key={row.id}
      id={row.id}
      updatedAt={row.updatedAt.toISOString()}
      liveSlug={row.published ? row.slug : null}
      initial={{
        slug: row.slug,
        title: row.title,
        year: row.year,
        role: row.role,
        client: row.client,
        timeline: row.timeline,
        team: row.team,
        tags: row.tags,
        summary: row.summary,
        cover: row.cover,
        gallery: row.gallery,
        problem: row.problem,
        contribution: row.contribution,
        process: row.process,
        result: row.result,
        story: row.story,
        links: row.links,
        featured: row.featured,
        published: row.published,
        seoDescription: row.seoDescription ?? undefined,
      }}
    />
  );
}
