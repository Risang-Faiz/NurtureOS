/**
 * /preview/<id> — the owner sees a project exactly as visitors would, before
 * publishing it (drafts included, last saved version). Owner-only: the Proxy
 * sends everyone else to /login, and the page checks the session again on the
 * server. Never indexed, never cached.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getProjectById, listProjects } from "@/app/admin/queries";
import { ProjectView } from "@/components/project/ProjectView";
import { getProfile, rowToProject } from "@/content";
import { copy } from "@/content/copy";
import { PROJECT_WORLD } from "@/engine/schedule";
import { SkySection } from "@/engine/SkySection";
import { requireOwner } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: copy.preview.metaTitle,
  robots: { index: false, follow: false },
};

async function Preview({ params }: Pick<PageProps<"/preview/[id]">, "params">) {
  await connection(); // per request, never prerendered (the session check reads the clock)
  await requireOwner();
  const { id } = await params;
  const row = await getProjectById(Number(id));
  if (!row || row.deletedAt) notFound();
  const [all, profile] = await Promise.all([listProjects(), getProfile()]);
  const project = rowToProject(row);

  return (
    <>
      <div
        role="status"
        className="fixed inset-x-0 top-0 z-50 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-ink/90 px-4 py-2 text-center text-sm text-white backdrop-blur"
      >
        <span>{project.published ? copy.preview.bannerLive : copy.preview.bannerDraft}</span>
        <Link href={`/admin/projects/${row.id}`} className="font-semibold underline underline-offset-4">
          {copy.preview.back}
        </Link>
      </div>
      <div className="pt-10">
        <ProjectView
          project={project}
          position={Math.max(1, all.findIndex((p) => p.id === row.id) + 1)}
          total={all.length}
          next={null}
          contactEmail={profile.contactEmail}
        />
      </div>
    </>
  );
}

export default function PreviewPage({ params }: PageProps<"/preview/[id]">) {
  return (
    <Suspense fallback={<SkySection world={PROJECT_WORLD.top} aria-hidden className="h-[100svh]" />}>
      <Preview params={params} />
    </Suspense>
  );
}
