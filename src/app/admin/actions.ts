"use server";
/**
 * Every write the site can do. Each action:
 *   1. checks the caller is the owner (assertOwner, server-side, always),
 *   2. validates input with zod (src/lib/validation.ts),
 *   3. writes, then updateTag("content") so public pages refresh.
 */
import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { CONTENT_TAG, STARS_TAG } from "@/content";
import { getDb, schema } from "@/db";
import { assertOwner } from "@/lib/auth/dal";
import { deleteImages, storeImage } from "@/lib/storage";
import {
  firstIssue,
  issueField,
  profileSchema,
  projectSchema,
  settingsSchema,
} from "@/lib/validation";
import type { ImageAsset } from "@/content/types";

export type ActionResult = {
  ok?: boolean;
  error?: string;
  /** Top-level form field the error is about, so the form can jump to it. */
  field?: string;
  /** The saved row's new updatedAt (ISO), for the next save's conflict check. */
  updatedAt?: string;
};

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

/**
 * Create (id = null) or update a project. `baseUpdatedAt` is the updatedAt the
 * form was loaded with: if the row changed since (another tab saved), nothing
 * is overwritten and the owner is asked to reload.
 */
export async function saveProject(id: number | null, payload: string, baseUpdatedAt?: string): Promise<ActionResult> {
  await assertOwner();
  const parsed = projectSchema.safeParse(parseJson(payload));
  if (!parsed.success) return { error: firstIssue(parsed.error), field: issueField(parsed.error) };
  const input = parsed.data;
  const db = await dbOrError();

  const clash = await db
    .select({ id: schema.projects.id, deletedAt: schema.projects.deletedAt })
    .from(schema.projects)
    .where(eq(schema.projects.slug, input.slug))
    .limit(1);
  if (clash.length && clash[0].id !== id)
    return {
      error: clash[0].deletedAt
        ? `Slug: "${input.slug}" is used by a project in the Trash. Pick another, or empty the Trash first.`
        : `Slug: another project already uses "${input.slug}".`,
      field: "slug",
    };

  const now = new Date();
  const values = { ...input, seoDescription: input.seoDescription || null, updatedAt: now };

  if (id === null) {
    const last = await db
      .select({ sortOrder: schema.projects.sortOrder })
      .from(schema.projects)
      .orderBy(asc(schema.projects.sortOrder));
    const sortOrder = last.length ? last[last.length - 1].sortOrder + 1 : 0;
    const [row] = await db
      .insert(schema.projects)
      .values({ ...values, sortOrder, publishedAt: input.published ? now : null })
      .returning({ id: schema.projects.id });
    updateTag(CONTENT_TAG);
    redirect(`/admin/projects/${row.id}?saved=1`);
  }

  const projectId = asId(id);
  const [current] = await db
    .select({
      slug: schema.projects.slug,
      publishedAt: schema.projects.publishedAt,
      previousSlugs: schema.projects.previousSlugs,
      updatedAt: schema.projects.updatedAt,
      deletedAt: schema.projects.deletedAt,
    })
    .from(schema.projects)
    .where(eq(schema.projects.id, projectId))
    .limit(1);
  if (!current) return { error: "This project doesn't exist any more (deleted in another tab?)." };
  if (current.deletedAt) return { error: "This project is in the Trash. Restore it first to edit it." };
  if (baseUpdatedAt && current.updatedAt.toISOString() !== baseUpdatedAt)
    return {
      error:
        "This project was saved somewhere else (another tab or device) after you opened it. Copy anything you need, then reload the page so nothing gets overwritten.",
    };

  // A published address that changes keeps working: the old slug redirects.
  let previousSlugs = current.previousSlugs.filter((s) => s !== input.slug);
  if (current.slug !== input.slug && current.publishedAt) previousSlugs = [...previousSlugs, current.slug].slice(-20);

  await db
    .update(schema.projects)
    .set({ ...values, previousSlugs, publishedAt: current.publishedAt ?? (input.published ? now : null) })
    .where(eq(schema.projects.id, projectId));
  updateTag(CONTENT_TAG);
  return { ok: true, updatedAt: now.toISOString() };
}

/** Copy a project as a new draft ("… (copy)", slug "…-copy") and open it. */
export async function duplicateProject(id: number): Promise<ActionResult> {
  await assertOwner();
  const db = await dbOrError();
  const [src] = await db.select().from(schema.projects).where(eq(schema.projects.id, asId(id))).limit(1);
  if (!src) return { error: "Project not found." };

  const taken = new Set((await db.select({ slug: schema.projects.slug }).from(schema.projects)).map((r) => r.slug));
  const stem = `${src.slug}-copy`.slice(0, 74);
  let slug = stem;
  for (let n = 2; taken.has(slug); n++) slug = `${stem}-${n}`;

  const last = await db
    .select({ sortOrder: schema.projects.sortOrder })
    .from(schema.projects)
    .orderBy(asc(schema.projects.sortOrder));
  const { id: _id, createdAt: _c, updatedAt: _u, publishedAt: _p, deletedAt: _d, ...rest } = src;
  void [_id, _c, _u, _p, _d];
  const [row] = await db
    .insert(schema.projects)
    .values({
      ...rest,
      slug,
      title: `${src.title} (copy)`.slice(0, 120),
      published: false,
      featured: false,
      previousSlugs: [],
      sortOrder: (last.at(-1)?.sortOrder ?? 0) + 1,
    })
    .returning({ id: schema.projects.id });
  redirect(`/admin/projects/${row.id}?copied=1`);
}

/** Move to the Trash: hidden from the site and the list, can be restored. */
export async function deleteProject(id: number): Promise<void> {
  await assertOwner();
  const db = await dbOrError();
  await db
    .update(schema.projects)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(schema.projects.id, asId(id)));
  updateTag(CONTENT_TAG);
  redirect("/admin?trashed=1");
}

/** Bring a project back from the Trash, as a draft (it won't reappear on the site by surprise). */
export async function restoreProject(id: number): Promise<ActionResult> {
  await assertOwner();
  const db = await dbOrError();
  await db
    .update(schema.projects)
    .set({ deletedAt: null, published: false, updatedAt: new Date() })
    .where(eq(schema.projects.id, asId(id)));
  updateTag(CONTENT_TAG);
  return { ok: true };
}

/** Image URLs a project row uses (cover + gallery). */
const imagesOf = (r: { cover: ImageAsset; gallery: ImageAsset[] }) => [r.cover.url, ...r.gallery.map((g) => g.url)];

/**
 * Delete trashed projects for good (one id, or the whole Trash), including
 * their uploaded images, unless another project or the portrait still uses one.
 */
export async function purgeProjects(id: number | "all"): Promise<ActionResult> {
  await assertOwner();
  const db = await dbOrError();
  const trashed = await db
    .select({ id: schema.projects.id, cover: schema.projects.cover, gallery: schema.projects.gallery })
    .from(schema.projects)
    .where(id === "all" ? isNotNull(schema.projects.deletedAt) : and(eq(schema.projects.id, asId(id)), isNotNull(schema.projects.deletedAt)));
  if (!trashed.length) return { ok: true };

  const gone = new Set(trashed.map((r) => r.id));
  const others = await db.select({ id: schema.projects.id, cover: schema.projects.cover, gallery: schema.projects.gallery }).from(schema.projects);
  const [profileRow] = await db.select({ portrait: schema.profile.portrait }).from(schema.profile).limit(1);
  const stillUsed = new Set([...others.filter((r) => !gone.has(r.id)).flatMap(imagesOf), ...(profileRow ? [profileRow.portrait.url] : [])]);

  await db.delete(schema.projects).where(inArray(schema.projects.id, [...gone]));
  await deleteImages(trashed.flatMap(imagesOf).filter((u) => !stillUsed.has(u)));
  return { ok: true };
}

export async function setProjectFlag(id: number, flag: "published" | "featured", value: boolean): Promise<ActionResult> {
  await assertOwner();
  if (flag !== "published" && flag !== "featured") throw new Error("Bad flag");
  const db = await dbOrError();
  const projectId = asId(id);
  const [row] = await db.select().from(schema.projects).where(eq(schema.projects.id, projectId)).limit(1);
  if (!row) return { error: "Project not found." };
  if (flag === "published") {
    if (value) {
      // Same rules as the form: a published project needs a real cover, alt text and a summary.
      const check = projectSchema.safeParse({ ...row, seoDescription: row.seoDescription ?? undefined, published: true });
      if (!check.success) return { error: `Can't publish "${row.title}" yet. ${firstIssue(check.error)}` };
    }
    await db
      .update(schema.projects)
      .set({ published: !!value, publishedAt: row.publishedAt ?? (value ? new Date() : null), updatedAt: new Date() })
      .where(eq(schema.projects.id, projectId));
  } else {
    await db.update(schema.projects).set({ featured: !!value, updatedAt: new Date() }).where(eq(schema.projects.id, projectId));
  }
  updateTag(CONTENT_TAG);
  return { ok: true };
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

/** Removes every visitor star (Settings → Visitor stars). */
export async function clearStars(): Promise<ActionResult> {
  await assertOwner();
  const db = await dbOrError();
  await db.delete(schema.wishStars);
  updateTag(STARS_TAG);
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
