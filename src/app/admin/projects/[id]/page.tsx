import { notFound } from "next/navigation";
import { getProjectById } from "../../queries";
import { ProjectForm } from "../ProjectForm";

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  const row = await getProjectById(Number(id));
  if (!row) notFound();

  return (
    <ProjectForm
      key={row.id}
      id={row.id}
      initial={{
        slug: row.slug,
        title: row.title,
        year: row.year,
        role: row.role,
        tags: row.tags,
        summary: row.summary,
        cover: row.cover,
        gallery: row.gallery,
        story: row.story,
        links: row.links,
        featured: row.featured,
        published: row.published,
        seoDescription: row.seoDescription ?? undefined,
      }}
    />
  );
}
