/** /admin/trash — deleted projects: restore one, delete one for good, or empty the Trash. */
import Image from "next/image";
import Link from "next/link";
import { skipOptimizer } from "@/lib/images";
import { listTrash } from "../queries";
import { TrashActions } from "./TrashActions";

/** Fresh owner-only data on every request; navigations wait for it. */
export const instant = false;

const when = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

export default async function TrashPage() {
  const items = await listTrash();

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/admin" className="text-sm text-ink-soft hover:text-ink">
            ← All projects
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">Trash</h1>
          <p className="text-sm text-ink-soft">
            Deleted projects wait here. Restored projects come back as drafts. Deleting for good also removes their uploaded images.
          </p>
        </div>
        {items.length > 0 && <TrashActions id="all" title={`${items.length} project${items.length === 1 ? "" : "s"}`} />}
      </div>

      {items.length === 0 ? (
        <div className="admin-card p-8 text-center text-ink-soft">The Trash is empty.</div>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => (
            <li key={p.id} className="admin-card flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap">
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-black/5 opacity-70 grayscale">
                <Image src={p.cover.url} alt="" fill sizes="96px" unoptimized={skipOptimizer(p.cover.url)} className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{p.title}</p>
                <p className="mt-0.5 text-sm text-ink-soft">
                  /work/{p.slug} · deleted {p.deletedAt ? when(p.deletedAt) : ""}
                </p>
              </div>
              <TrashActions id={p.id} title={p.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
