"use server";
/**
 * Every write the site can do. Each action:
 *   1. checks the caller is the owner (assertOwner, server-side, always),
 *   2. validates input with zod (src/lib/validation.ts),
 *   3. writes, then updateTag("content") so public pages refresh.
 */
import { asc, eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { CONTENT_TAG } from "@/content";
import { getDb, schema } from "@/db";
import { assertOwner } from "@/lib/auth/dal";
import { storeImage } from "@/lib/storage";
import {
  firstIssue,
  profileSchema,
  projectSchema,
  settingsSchema,
} from "@/lib/validation";
import type { ImageAsset } from "@/content/types";

export type ActionResult = { ok?: boolean; error?: string };

async function dbOrError() {
  const db = await getDb();
  if (!db) throw new Error("No database configured (set DATABASE_URL).");
  return db;
}

function parseJson(payload: string): unknown {
  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

function asId(id: unknown): number {
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) throw new Error("Bad id");
  return n;
}

/* ── Projects ─────────────────────────────────────────────────────────── */

export async function saveProject(id: number | null, payload: string): Promise<ActionResult> {
  await assertOwner();
  const parsed = projectSchema.safeParse(parseJson(payload));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const input = parsed.data;
  const db = await dbOrError();

  const clash = await db
    .select({ id: schema.projects.id })
    .from(schema.projects)
    .where(eq(schema.projects.slug, input.slug))
    .limit(1);
  if (clash.length && clash[0].id !== id) return { error: `Another project already uses the slug "${input.slug}".` };

  const values = { ...input, seoDescription: input.seoDescription || null, updatedAt: new Date() };

  if (id === null) {
    const last = await db
      .select({ sortOrder: schema.projects.sortOrder })
      .from(schema.projects)
      .orderBy(asc(schema.projects.sortOrder));
    const sortOrder = last.length ? last[last.length - 1].sortOrder + 1 : 0;
    const [row] = await db
      .insert(schema.projects)
      .values({ ...values, sortOrder, publishedAt: input.published ? new Date() : null })
      .returning({ id: schema.projects.id });
    updateTag(CONTENT_TAG);
    redirect(`/admin/projects/${row.id}?saved=1`);
  }

  const projectId = asId(id);
  const [current] = await db
    .select({ publishedAt: schema.projects.publishedAt })
    .from(schema.projects)
    .where(eq(schema.projects.id, projectId))
    .limit(1);
  if (!current) return { error: "Project not found." };
  await db
    .update(schema.projects)
    .set({ ...values, publishedAt: current.publishedAt ?? (input.published ? new Date() : null) })
    .where(eq(schema.projects.id, projectId));
  updateTag(CONTENT_TAG);
  return { ok: true };
}

export async function deleteProject(id: number): Promise<void> {
  await assertOwner();
  const db = await dbOrError();
  await db.delete(schema.projects).where(eq(schema.projects.id, asId(id)));
  updateTag(CONTENT_TAG);
  redirect("/admin");
}

export async function setProjectFlag(id: number, flag: "published" | "featured", value: boolean): Promise<void> {
  await assertOwner();
  if (flag !== "published" && flag !== "featured") throw new Error("Bad flag");
  const db = await dbOrError();
  const projectId = asId(id);
  if (flag === "published") {
    const [row] = await db
      .select({ publishedAt: schema.projects.publishedAt })
      .from(schema.projects)
      .where(eq(schema.projects.id, projectId));
    await db
      .update(schema.projects)
      .set({ published: !!value, publishedAt: row?.publishedAt ?? (value ? new Date() : null), updatedAt: new Date() })
      .where(eq(schema.projects.id, projectId));
  } else {
    await db.update(schema.projects).set({ featured: !!value, updatedAt: new Date() }).where(eq(schema.projects.id, projectId));
  }
  updateTag(CONTENT_TAG);
}

/** Move a project one step up (-1) or down (+1) in the order. */
export async function moveProject(id: number, direction: -1 | 1): Promise<void> {
  await assertOwner();
  const db = await dbOrError();
  const rows = await db
    .select({ id: schema.projects.id })
    .from(schema.projects)
    .orderBy(asc(schema.projects.sortOrder), asc(schema.projects.id));
  const ids = rows.map((r) => r.id);
  const i = ids.indexOf(asId(id));
  const j = i + (direction === -1 ? -1 : 1);
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (let k = 0; k < ids.length; k++) {
    await db.update(schema.projects).set({ sortOrder: k }).where(eq(schema.projects.id, ids[k]));
  }
  updateTag(CONTENT_TAG);
}

/* ── Images ───────────────────────────────────────────────────────────── */

export async function uploadImage(formData: FormData): Promise<{ image?: ImageAsset; error?: string }> {
  await assertOwner();
  const file = formData.get("file");
  const folder = formData.get("folder") === "profile" ? "profile" : "projects";
  const alt = String(formData.get("alt") ?? "").slice(0, 300);
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image first." };
  try {
    return { image: await storeImage(file, folder, alt) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed." };
  }
}

/* ── Profile & settings ───────────────────────────────────────────────── */

export async function saveProfile(payload: string): Promise<ActionResult> {
  await assertOwner();
  const parsed = profileSchema.safeParse(parseJson(payload));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const db = await dbOrError();
  const v = parsed.data;
  const values = { ...v, resumeUrl: v.resumeUrl || null, updatedAt: new Date() };
  await db
    .insert(schema.profile)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: schema.profile.id, set: values });
  updateTag(CONTENT_TAG);
  return { ok: true };
}

export async function saveSettings(payload: string): Promise<ActionResult> {
  await assertOwner();
  const parsed = settingsSchema.safeParse(parseJson(payload));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const db = await dbOrError();
  const values = { ...parsed.data, updatedAt: new Date() };
  await db
    .insert(schema.siteSettings)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: schema.siteSettings.id, set: values });
  updateTag(CONTENT_TAG);
  return { ok: true };
}
