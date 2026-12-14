"use client";
/** Quick actions on a project row: reorder, publish/unpublish, feature. */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string } | void>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (res && res.error) setError(res.error);
      router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-1" aria-busy={pending}>
      {error && (
        <p role="alert" className="appear w-full text-right text-xs text-red-700 sm:order-last">
          {error}
        </p>
      )}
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
