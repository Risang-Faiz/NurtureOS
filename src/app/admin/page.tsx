/** /admin — all projects (drafts included), in display order. */
import Image from "next/image";
import Link from "next/link";
import { IconPencil, IconPlus, IconTrash } from "@/components/admin/icons";
import { listProjects, listTrash } from "./queries";
import { ProjectRowActions } from "./ProjectRowActions";

/** Fresh owner-only data on every request; navigations wait for it. */
export const instant = false;

const unoptimized = (url: string) => url.startsWith("/placeholder/") || url.startsWith("/uploads/") || url.endsWith(".svg");

export default async function AdminProjectsPage({ searchParams }: PageProps<"/admin">) {
  const [projects, trash, sp] = await Promise.all([listProjects(), listTrash(), searchParams]);
  const featuredLive = projects.filter((p) => p.featured && p.published);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-ink-soft">
            {projects.filter((p) => p.published).length} published · {featuredLive.length} featured on the home page (max 6)
          </p>
          {featuredLive.length > 6 && (
            <p role="status" className="mt-1 text-sm font-medium text-red-700">
              Only the first 6 featured projects (in this order) show on the home page:{" "}
              {featuredLive
                .slice(6)
                .map((p) => p.title)
                .join(", ")}{" "}
              {featuredLive.length - 6 === 1 ? "is" : "are"} hidden there.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/trash" className="admin-btn">
            <IconTrash width={16} height={16} /> Trash{trash.length ? ` (${trash.length})` : ""}
          </Link>
          <Link href="/admin/projects/new" className="admin-btn-primary">
            <IconPlus /> New project
          </Link>
        </div>
      </div>

      {sp.trashed && (
        <p role="status" className="admin-card mb-4 px-4 py-3 text-sm">
          Moved to the Trash. Changed your mind?{" "}
          <Link href="/admin/trash" className="font-semibold underline underline-offset-4">
            Restore it from the Trash
          </Link>
          .
        </p>
      )}
      {projects.length === 0 ? (
        <div className="admin-card p-8 text-center text-ink-soft">No projects yet. Add your first one.</div>
      ) : (
        <ol className="space-y-3">
          {projects.map((p, i) => (
            <li key={p.id} className="admin-card flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap">
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-black/5">
                <Image
                  src={p.cover.url}
                  alt=""
                  fill
                  sizes="96px"
                  unoptimized={unoptimized(p.cover.url)}
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/projects/${p.id}`} className="font-semibold hover:underline">
                    {p.title}
                  </Link>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      p.published ? "bg-grass-100 text-grass-900" : "bg-black/5 text-ink-soft"
                    }`}
                  >
                    {p.published ? "Published" : "Draft"}
                  </span>
                  {p.featured && <span className="rounded-full bg-sun-200 px-2 py-0.5 text-xs font-medium text-ink">Featured</span>}
                </div>
                <p className="mt-0.5 text-sm text-ink-soft">
                  {p.year} · /work/{p.slug}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <ProjectRowActions
                  id={p.id}
                  published={p.published}
                  featured={p.featured}
                  isFirst={i === 0}
                  isLast={i === projects.length - 1}
                />
                <Link href={`/admin/projects/${p.id}`} className="admin-btn" aria-label={`Edit ${p.title}`}>
                  <IconPencil width={16} height={16} /> Edit
                </Link>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
