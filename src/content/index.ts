/**
 * Content repository — the ONLY way components get content.
 * Today it reads the seed file. In Phase 4 the bodies of these functions
 * switch to Supabase (wrapped in `use cache` + cacheTag); signatures stay the same.
 */
import { seedProfile, seedProjects, seedSettings } from "./seed";
import type { Profile, Project, SiteSettings } from "./types";

export type { ImageAsset, LinkItem, Profile, Project, SiteSettings } from "./types";

const byOrder = (a: Project, b: Project) => a.sortOrder - b.sortOrder;

export async function getProfile(): Promise<Profile> {
  return seedProfile;
}

export async function getSettings(): Promise<SiteSettings> {
  return seedSettings;
}

/** Published projects, in the owner's chosen order. */
export async function getProjects(): Promise<Project[]> {
  return seedProjects.filter((p) => p.published).sort(byOrder);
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
