"use client";
/** Restore / delete-for-good buttons for one trashed project, or "Empty Trash" for all. */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IconTrash } from "@/components/admin/icons";
import { purgeProjects, restoreProject } from "../actions";

export function TrashActions({ id, title }: { id: number | "all"; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (res.error) setError(res.error);
      router.refresh();
    });

  const purge = () => {
    const what = id === "all" ? `all ${title} in the Trash` : `"${title}"`;
    if (window.confirm(`Delete ${what} for good, with their uploaded images? This can't be undone.`)) run(() => purgeProjects(id));
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-busy={pending}>
      {error && (
        <p role="alert" className="appear w-full text-sm text-red-700">
          {error}
        </p>
      )}
      {id !== "all" && (
        <button type="button" className="admin-btn" disabled={pending} onClick={() => run(() => restoreProject(id))}>
          Restore
        </button>
      )}
      <button type="button" className="admin-btn border-red-200 text-red-700 hover:border-red-400" disabled={pending} onClick={purge}>
        <IconTrash width={16} height={16} /> {id === "all" ? "Empty Trash" : "Delete for good"}
      </button>
    </div>
  );
}
