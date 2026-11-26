/**
 * Server-side validation for everything /admin can save. The browser form is
 * a convenience; these schemas are the real gate.
 */
import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);

const url = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => /^https?:\/\//i.test(v) || v.startsWith("/"), "Must start with https:// or /");

export const imageSchema = z.object({
  url,
  alt: text(300),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  caption: text(300).optional(),
});

export const linkSchema = z.object({ label: text(80).min(1, "Link needs a label"), url });

export const projectSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes only"),
  title: text(120).min(1, "Title is required"),
  year: z.number().int().min(1990).max(2100),
  role: text(160),
  tags: z.array(text(40).min(1)).max(12),
  summary: text(400),
  cover: imageSchema,
  gallery: z.array(imageSchema).max(40),
  story: text(40000),
  links: z.array(linkSchema).max(10),
  featured: z.boolean(),
  published: z.boolean(),
  seoDescription: text(300).optional(),
});
export type ProjectInput = z.infer<typeof projectSchema>;

export const profileSchema = z.object({
  name: text(80).min(1, "Name is required"),
  headline: text(200),
  bio: text(2000),
  skills: z.array(text(40).min(1)).max(24),
  portrait: imageSchema,
  currentStatus: text(200),
  socials: z.array(linkSchema).max(10),
  contactEmail: z.union([z.literal(""), z.string().trim().email("Contact email looks wrong").max(200)]),
  location: text(80),
  timezone: text(60).refine((tz) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "Unknown time zone (e.g. Asia/Jakarta)"),
  resumeUrl: z.union([z.literal(""), url]).optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/** First path segments the site already uses; the secret page can't take them. */
const RESERVED_PATHS = new Set([
  "work",
  "tokens",
  "admin",
  "login",
  "placeholder",
  "uploads",
  "api",
  "sitemap.xml",
  "robots.txt",
  "opengraph-image",
  "favicon.ico",
]);

export const settingsSchema = z.object({
  secretEnabled: z.boolean(),
  soundDefaultOn: z.boolean(),
  secretPath: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9-]+$/, "Secret path: lowercase letters, numbers and dashes")
    .refine((p) => !RESERVED_PATHS.has(p), "Secret path: that address is already used by the site"),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

/** First human-readable message from a zod error. */
export function firstIssue(err: z.ZodError): string {
  const i = err.issues[0];
  return i ? `${i.path.join(".") || "form"}: ${i.message}` : "Invalid input";
}
