/**
 * /admin shell. The owner check runs here on the server (requireOwner) inside
 * a Suspense boundary (Cache Components: reading cookies must stream). Pages
 * below also only run inside this boundary, after the check.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { BackstageWorld } from "@/components/admin/BackstageWorld";
import { IconExternal } from "@/components/admin/icons";
import { requireOwner } from "@/lib/auth/dal";
import { logout } from "../login/actions";
import { AdminNav } from "./AdminNav";
import { adminDb } from "./queries";

export const metadata: Metadata = { title: "Backstage", robots: { index: false, follow: false } };

/** Backstage is always fresh, per-request data (never prerendered), so navigations may wait for it. */
export const instant = false;

async function Gate({ children }: { children: ReactNode }) {
  const email = await requireOwner();
  const db = await adminDb();

  return (
    <>
      <header className="sticky top-3 z-20 mx-auto mt-3 max-w-5xl px-3">
        <div className="glass-bar flex items-center gap-3 rounded-full px-4 py-2.5">
          <Link href="/admin" className="shrink-0 font-semibold tracking-tight">
            Polaris <span className="serif-accent font-normal text-ink-soft">backstage</span>
          </Link>
          <AdminNav />
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link href="/" target="_blank" className="admin-btn hidden sm:inline-flex">
              View site <IconExternal width={15} height={15} />
            </Link>
            <form action={logout}>
              <button type="submit" className="admin-btn" title={email}>
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="glass-sheet mx-3 my-6 max-w-5xl px-4 py-7 sm:px-7 md:mx-auto md:my-8 md:py-9">
        {db ? (
          children
        ) : (
          <div className="admin-card p-6">
            <h1 className="text-lg font-semibold">No database configured</h1>
            <p className="mt-2 text-sm text-ink-soft">
              Set <code>DATABASE_URL</code> (Supabase or Neon Postgres) and run <code>npm run db:migrate</code>. Until
              then the public site shows the built-in placeholder content.
            </p>
          </div>
        )}
      </main>
    </>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-root backstage">
      <BackstageWorld />
      <Suspense fallback={<p className="p-8 text-sm font-medium text-white drop-shadow-[0_1px_8px_rgb(10_42_143/0.6)]">Checking your session…</p>}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}
