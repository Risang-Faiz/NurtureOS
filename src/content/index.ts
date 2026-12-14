/**
 * Content repository — the ONLY way public pages get content.
 *
 * Reads the database when one is configured (see src/db/index.ts), otherwise
 * the read-only fake seed. Every function is cached (`use cache`, tag
 * "content") so public pages stay static; /admin calls updateTag("content")
 * after each save, and the next visit sees the change.
 */
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { seedProfile, seedProjects, seedSettings, seedTracks } from "./seed";
import type { Profile, Project, SiteSettings, SkyStar, Track } from "./types";

export type { ContentsText, ImageAsset, LinkItem, Profile, Project, SiteSettings, SkyStar, Track } from "./types";

export const CONTENT_TAG = "content";
/** Visitors' stars change on their own (not from /admin), so they have their own tag. */
export const STARS_TAG = "stars";
/** At most this many visitor stars are kept; the oldest go first. */
export const MAX_STARS = 2000;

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
    problem: r.problem,
    contribution: r.contribution,
    process: r.process,
    result: r.result,
    story: r.story,
    client: r.client,
    timeline: r.timeline,
    team: r.team,
    links: r.links,
    featured: r.featured,
    sortOrder: r.sortOrder,
    published: r.published,
    seoDescription: r.seoDescription ?? undefined,
    previousSlugs: r.previousSlugs,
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
  return {
    secretEnabled: row.secretEnabled,
    soundDefaultOn: row.soundDefaultOn,
    secretPath: row.secretPath,
    contents: row.contents ?? {},
    starsEnabled: row.starsEnabled,
  };
}

/** Stars left by visitors (newest first), for the night page. */
export async function getStars(): Promise<SkyStar[]> {
  "use cache";
  cacheLife("max");
  cacheTag(STARS_TAG);
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ x: schema.wishStars.x, y: schema.wishStars.y })
    .from(schema.wishStars)
    .orderBy(desc(schema.wishStars.id))
    .limit(MAX_STARS);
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
    .where(and(eq(schema.projects.published, true), isNull(schema.projects.deletedAt)))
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

/** Current slug of the published project that used to live at `slug`, if any. */
export async function findMovedProject(slug: string): Promise<string | null> {
  const list = await getProjects();
  if (list.some((p) => p.slug === slug)) return null;
  return list.find((p) => p.previousSlugs.includes(slug))?.slug ?? null;
}

/** The project that comes after `slug`, wrapping around to the first. */
export async function getNextProject(slug: string): Promise<Project | null> {
  const list = await getProjects();
  const i = list.findIndex((p) => p.slug === slug);
  if (i === -1 || list.length < 2) return null;
  return list[(i + 1) % list.length];
}

/**
 * Records for the Contents turntable (experiment recordMusic). Static seed for
 * now (files in public/music); the same function can later read the database.
 */
export async function getTracks(): Promise<Track[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CONTENT_TAG);
  return seedTracks;
}
