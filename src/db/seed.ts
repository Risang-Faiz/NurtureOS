import "server-only";
/**
 * Inserts the fake placeholder content (src/content/seed.ts) into an empty
 * database. Never touches a database that already has content.
 */
import { seedProfile, seedProjects, seedSettings } from "@/content/seed";
import type { Db } from "./index";
import { profile, projects, siteSettings } from "./schema";

export async function seedIfEmpty(db: Db) {
  const existing = await db.select({ id: profile.id }).from(profile).limit(1);
  if (existing.length > 0) return;

  await db.insert(profile).values({ id: 1, ...seedProfile, resumeUrl: seedProfile.resumeUrl ?? null });
  await db.insert(siteSettings).values({ id: 1, ...seedSettings });
  await db.insert(projects).values(
    seedProjects.map((p) => ({
      ...p,
      seoDescription: p.seoDescription ?? null,
      createdAt: new Date(p.createdAt),
      updatedAt: new Date(p.updatedAt),
      publishedAt: p.publishedAt ? new Date(p.publishedAt) : null,
    })),
  );
}
