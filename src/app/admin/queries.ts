import "server-only";
/** Uncached reads for /admin (always fresh, includes drafts). */
import { asc, count, desc, eq, isNotNull, isNull } from "drizzle-orm";
import { connection } from "next/server";
import { getDb, schema } from "@/db";

export async function adminDb() {
  await connection();
  return getDb();
}

export async function listProjects() {
  await connection(); // always fresh, never prerendered
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(schema.projects)
    .where(isNull(schema.projects.deletedAt))
    .orderBy(asc(schema.projects.sortOrder), asc(schema.projects.id));
}

export async function getProjectById(id: number) {
  await connection(); // always fresh, never prerendered
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return null;
  const [row] = await db.select().from(schema.projects).where(eq(schema.projects.id, id)).limit(1);
  return row ?? null;
}

export async function getProfileRow() {
  await connection(); // always fresh, never prerendered
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1)).limit(1);
  return row ?? null;
}

export async function getSettingsRow() {
  await connection(); // always fresh, never prerendered
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(schema.siteSettings).where(eq(schema.siteSettings.id, 1)).limit(1);
  return row ?? null;
}

/** How many visitor stars are stored. */
export async function countStars() {
  await connection();
  const db = await getDb();
  if (!db) return 0;
  const [row] = await db.select({ n: count() }).from(schema.wishStars);
  return row?.n ?? 0;
}

/** Projects in the Trash, most recently deleted first. */
export async function listTrash() {
  await connection(); // always fresh, never prerendered
  const db = await getDb();
  if (!db) return [];
  return db.select().from(schema.projects).where(isNotNull(schema.projects.deletedAt)).orderBy(desc(schema.projects.deletedAt));
}
