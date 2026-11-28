/**
 * Database schema (Postgres). Same schema runs on:
 * - PGlite (embedded Postgres in a file, .data/pglite) for local development
 * - any hosted Postgres (Supabase / Neon) in production via DATABASE_URL
 * Rich fields (images, links, tags) are jsonb so the shapes match src/content/types.ts.
 */
import { boolean, integer, jsonb, pgTable, real, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { ContentsText, ImageAsset, LinkItem } from "@/content/types";

export const projects = pgTable(
  "projects",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    year: integer("year").notNull(),
    role: text("role").notNull().default(""),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    summary: text("summary").notNull().default(""),
    cover: jsonb("cover").$type<ImageAsset>().notNull(),
    gallery: jsonb("gallery").$type<ImageAsset[]>().notNull().default([]),
    // The story, in four markdown parts (shown in this order, gallery after Process).
    problem: text("problem").notNull().default(""),
    contribution: text("contribution").notNull().default(""),
    process: text("process").notNull().default(""),
    result: text("result").notNull().default(""),
    /** Optional extra chapters after Result, split at "## Heading". Older projects keep their whole story here. */
    story: text("story").notNull().default(""),
    client: text("client").notNull().default(""),
    timeline: text("timeline").notNull().default(""),
    team: text("team").notNull().default(""),
    links: jsonb("links").$type<LinkItem[]>().notNull().default([]),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    published: boolean("published").notNull().default(false),
    seoDescription: text("seo_description"),
    /** Earlier slugs; visiting /work/<old> redirects to the current one. */
    previousSlugs: jsonb("previous_slugs").$type<string[]>().notNull().default([]),
    /** Set when moved to the Trash; null = not deleted. */
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("projects_slug_idx").on(t.slug)],
);

/** Single row (id = 1). */
export const profile = pgTable("profile", {
  id: integer("id").primaryKey().default(1),
  name: text("name").notNull(),
  headline: text("headline").notNull().default(""),
  bio: text("bio").notNull().default(""),
  skills: jsonb("skills").$type<string[]>().notNull().default([]),
  portrait: jsonb("portrait").$type<ImageAsset>().notNull(),
  currentStatus: text("current_status").notNull().default(""),
  socials: jsonb("socials").$type<LinkItem[]>().notNull().default([]),
  contactEmail: text("contact_email").notNull().default(""),
  location: text("location").notNull().default(""),
  timezone: text("timezone").notNull().default("Asia/Jakarta"),
  resumeUrl: text("resume_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Single row (id = 1). */
export const siteSettings = pgTable("site_settings", {
  id: integer("id").primaryKey().default(1),
  secretEnabled: boolean("secret_enabled").notNull().default(true),
  soundDefaultOn: boolean("sound_default_on").notNull().default(false),
  secretPath: text("secret_path").notNull().default("night"),
  /** Owner's texts for the Contents section; {} = use the defaults. */
  contents: jsonb("contents_text").$type<ContentsText>().notNull().default({}),
  /** Visitors may leave a star at the Ending (shown on the night page). */
  starsEnabled: boolean("stars_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Stars left by visitors at the Ending; they shine on the secret night page.
 * x: 0…1 across the screen; y: 0…1 down the sky (0 = top, 1 = the horizon).
 * `key` is a one-way hash of (IP, day, secret), unique, so each visitor can
 * leave one star a day and no IP is ever stored. No text, so nothing to moderate.
 */
export const wishStars = pgTable("wish_stars", {
  id: serial("id").primaryKey(),
  x: real("x").notNull(),
  y: real("y").notNull(),
  key: text("key").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Failed sign-in attempts, for rate limiting. `key` is a hash, never a raw IP. */
export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  key: text("key").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});
