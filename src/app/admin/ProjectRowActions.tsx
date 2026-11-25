"use client";
/** Quick actions on a project row: reorder, publish/unpublish, feature. */
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { IconDown, IconEye, IconEyeOff, IconStar, IconUp } from "@/components/admin/icons";
import { moveProject, setProjectFlag } from "./actions";

export function ProjectRowActions({
  id,
  published,
  featured,
  isFirst,
  isLast,
}: {
  id: number;
  published: boolean;
  featured: boolean;
  isFirst: boolean;
  isLast: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<void>) =>
    start(async () => {
      await fn();
      router.refresh();
    });

  return (
    <div className="flex items-center gap-1" aria-busy={pending}>
      <button type="button" className="admin-btn px-2" disabled={pending || isFirst} onClick={() => run(() => moveProject(id, -1))} aria-label="Move up">
        <IconUp width={16} height={16} />
      </button>
      <button type="button" className="admin-btn px-2" disabled={pending || isLast} onClick={() => run(() => moveProject(id, 1))} aria-label="Move down">
        <IconDown width={16} height={16} />
      </button>
      <button
        type="button"
        className="admin-btn px-2"
        disabled={pending}
        onClick={() => run(() => setProjectFlag(id, "published", !published))}
        aria-label={published ? "Unpublish" : "Publish"}
        title={published ? "Unpublish" : "Publish"}
      >
        {published ? <IconEye width={16} height={16} /> : <IconEyeOff width={16} height={16} />}
      </button>
      <button
        type="button"
        className={`admin-btn px-2 ${featured ? "text-sun-600" : ""}`}
        disabled={pending}
        onClick={() => run(() => setProjectFlag(id, "featured", !featured))}
        aria-label={featured ? "Remove from home page" : "Feature on home page"}
        title={featured ? "Remove from home page" : "Feature on home page"}
      >
        <IconStar width={16} height={16} filled={featured} />
      </button>
    </div>
  );
}
