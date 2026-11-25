/**
 * Content repository — the ONLY way public pages get content.
 *
 * Reads the database when one is configured (see src/db/index.ts), otherwise
 * the read-only fake seed. Every function is cached (`use cache`, tag
 * "content") so public pages stay static; /admin calls updateTag("content")
 * after each save, and the next visit sees the change.
 */
import { cacheLife, cacheTag } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { seedProfile, seedProjects, seedSettings } from "./seed";
import type { Profile, Project, SiteSettings } from "./types";

export type { ImageAsset, LinkItem, Profile, Project, SiteSettings } from "./types";

export const CONTENT_TAG = "content";

type ProjectRow = typeof schema.projects.$inferSelect;

export function rowToProject(r: ProjectRow): Project {
  return {
    slug: r.slug,
    title: r.title,
    year: r.year,
    role: r.role,
    tags: r.tags,
    summary: r.summary,
    cover: r.cover,
    gallery: r.gallery,
    story: r.story,
    links: r.links,
    featured: r.featured,
    sortOrder: r.sortOrder,
    published: r.published,
    seoDescription: r.seoDescription ?? undefined,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    publishedAt: r.publishedAt?.toISOString(),
  };
}

export async function getProfile(): Promise<Profile> {
  "use cache";
  cacheLife("max");
  cacheTag(CONTENT_TAG);
  const db = await getDb();
  if (!db) return seedProfile;
  const [row] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1)).limit(1);
  if (!row) return seedProfile;
  return {
    name: row.name,
    headline: row.headline,
    bio: row.bio,
    skills: row.skills,
    portrait: row.portrait,
    currentStatus: row.currentStatus,
    socials: row.socials,
    contactEmail: row.contactEmail,
    location: row.location,
    timezone: row.timezone,
    resumeUrl: row.resumeUrl ?? undefined,
  };
}

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(CONTENT_TAG);
  const db = await getDb();
  if (!db) return seedSettings;
  const [row] = await db.select().from(schema.siteSettings).where(eq(schema.siteSettings.id, 1)).limit(1);
  if (!row) return seedSettings;
  return { secretEnabled: row.secretEnabled, soundDefaultOn: row.soundDefaultOn, secretPath: row.secretPath };
}

/** Published projects, in the owner's chosen order. */
export async function getProjects(): Promise<Project[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CONTENT_TAG);
  const db = await getDb();
  if (!db) return seedProjects.filter((p) => p.published).sort((a, b) => a.sortOrder - b.sortOrder);
  const rows = await db
    .select()
    .from(schema.projects)
    .where(eq(schema.projects.published, true))
    .orderBy(asc(schema.projects.sortOrder), asc(schema.projects.id));
  return rows.map(rowToProject);
}

/** Published + featured projects for the home page (max 6). */
export async function getFeaturedProjects(): Promise<Project[]> {
  return (await getProjects()).filter((p) => p.featured).slice(0, 6);
}

export async function getProject(slug: string): Promise<Project | null> {
  return (await getProjects()).find((p) => p.slug === slug) ?? null;
}

/** The project that comes after `slug`, wrapping around to the first. */
export async function getNextProject(slug: string): Promise<Project | null> {
  const list = await getProjects();
  const i = list.findIndex((p) => p.slug === slug);
  if (i === -1 || list.length < 2) return null;
  return list[(i + 1) % list.length];
}
