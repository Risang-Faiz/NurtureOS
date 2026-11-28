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
  .refine((v) => /^https?:\/\//i.test(v) || v.startsWith("/"), "must start with https:// (or / for a page on this site)");

export const imageSchema = z.object({
  url,
  alt: text(300),
  width: z.number().int().positive().max(20000),
  height: z.number().int().positive().max(20000),
  caption: text(300).optional(),
});

export const linkSchema = z.object({ label: text(80).min(1, "needs a label (e.g. GitHub)"), url });

const isPlaceholder = (url: string) => url.startsWith("/placeholder/");

export const projectSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1, "can't be empty")
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, numbers and dashes only"),
    title: text(120).min(1, "can't be empty"),
    year: z.number({ error: "Year: enter a year like 2026" }).int("Year: whole years only").min(1990, "Year: 1990 or later").max(2100, "Year: 2100 or earlier"),
    role: text(160),
    client: text(120),
    timeline: text(80),
    team: text(200),
    tags: z.array(text(40).min(1)).max(12),
    summary: text(400),
    cover: imageSchema,
    gallery: z.array(imageSchema).max(40),
    problem: text(20000),
    contribution: text(20000),
    process: text(20000),
    result: text(20000),
    story: text(40000),
    links: z.array(linkSchema).max(10),
    featured: z.boolean(),
    published: z.boolean(),
    seoDescription: text(300).optional(),
  })
  .superRefine((p, ctx) => {
    // Only what visitors will see has to be complete; drafts can be messy.
    if (!p.published) return;
    if (isPlaceholder(p.cover.url))
      ctx.addIssue({ code: "custom", path: ["cover"], message: "Cover image: upload a real cover before publishing" });
    if (!p.cover.alt)
      ctx.addIssue({ code: "custom", path: ["cover", "alt"], message: "Cover image: describe it in the alt text before publishing" });
    p.gallery.forEach((g, i) => {
      if (!g.alt)
        ctx.addIssue({
          code: "custom",
          path: ["gallery", i, "alt"],
          message: `Gallery image ${i + 1}: add alt text before publishing`,
        });
    });
    if (!p.summary)
      ctx.addIssue({ code: "custom", path: ["summary"], message: "Summary: write one or two sentences before publishing" });
  });
export type ProjectInput = z.infer<typeof projectSchema>;

export const profileSchema = z.object({
  name: text(80).min(1, "can't be empty"),
  headline: text(200),
  bio: text(2000),
  skills: z.array(text(40).min(1)).max(24),
  portrait: imageSchema,
  currentStatus: text(200),
  socials: z.array(linkSchema).max(10),
  contactEmail: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || z.email().safeParse(v).success, "looks wrong (e.g. name@example.com)"),
  location: text(80),
  timezone: text(60).refine((tz) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "unknown time zone (use one like Asia/Jakarta)"),
  resumeUrl: z
    .string()
    .trim()
    .max(2000)
    .refine((v) => v === "" || /^https?:\/\//i.test(v) || v.startsWith("/"), "must start with https:// (or / for a page on this site)")
    .optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

/** First path segments the site already uses; the secret page can't take them. */
const RESERVED_PATHS = new Set([
  "work",
  "tokens",
  "admin",
  "login",
  "preview",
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
  starsEnabled: z.boolean(),
  secretPath: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9-]+$/, "use lowercase letters, numbers and dashes only")
    .refine((p) => !RESERVED_PATHS.has(p), "that address is already used by the site"),
  contents: z.object({
    title: text(40).optional(),
    intro: text(300).optional(),
    chapters: z
      .object({ hero: text(40).optional(), about: text(40).optional(), work: text(40).optional(), ending: text(40).optional() })
      .optional(),
  }),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

/** Names the owner sees in /admin, by field key. */
const FIELD_NAMES: Record<string, string> = {
  slug: "Slug",
  title: "Title",
  year: "Year",
  role: "My role",
  tags: "Tags",
  summary: "Summary",
  cover: "Cover image",
  gallery: "Gallery image",
  story: "More chapters",
  links: "Link",
  seoDescription: "Search description",
  name: "Name",
  headline: "Headline",
  bio: "Bio",
  skills: "Skills",
  portrait: "Portrait",
  currentStatus: "Currently",
  socials: "Social link",
  contactEmail: "Contact email",
  location: "Location",
  timezone: "Time zone",
  resumeUrl: "Résumé link",
  secretPath: "Secret address",
  secretEnabled: "Secret page",
  soundDefaultOn: "Sound",
  starsEnabled: "Visitor stars",
  contents: "Contents",
  intro: "intro",
  chapters: "chapter line",
  hero: "Hello",
  about: "About",
  work: "Work",
  ending: "Thanks",
  alt: "alt text",
  url: "address",
  label: "label",
  caption: "caption",
  width: "size",
  height: "size",
};

/** "gallery.2.alt" → "Gallery image 3, alt text". */
export function fieldName(path: PropertyKey[]): string {
  const parts: string[] = [];
  for (const seg of path) {
    if (typeof seg === "number") parts[parts.length - 1] = `${parts[parts.length - 1] ?? "Item"} ${seg + 1}`;
    else parts.push(FIELD_NAMES[String(seg)] ?? String(seg));
  }
  return parts.join(", ") || "Form";
}

/** Plain-words version of zod's built-in messages; our own messages pass through. */
function plainMessage(i: z.core.$ZodIssue): string {
  if (i.code === "too_big") {
    const max = Number(i.maximum);
    if (i.origin === "string") return `is too long (max ${max} characters)`;
    if (i.origin === "array") return `has too many items (max ${max})`;
    return `must be ${max} or less`;
  }
  if (i.code === "too_small") {
    const min = Number(i.minimum);
    if (i.origin === "string") return min <= 1 ? "can't be empty" : `is too short (min ${min} characters)`;
    if (i.origin === "array") return `needs at least ${min}`;
    return `must be at least ${min}`;
  }
  if (i.code === "invalid_type") return "is missing or has the wrong kind of value";
  return i.message;
}

/** First human-readable message from a zod error, e.g. "Cover image, alt text: can't be empty". */
export function firstIssue(err: z.ZodError): string {
  const i = err.issues[0];
  if (!i) return "Something in the form isn't right.";
  const msg = plainMessage(i);
  // Custom messages that already name their field ("Slug: …") are shown as they are.
  return /^[A-Z][^:]{0,40}:/.test(msg) ? msg : `${fieldName(i.path)}: ${msg}`;
}

/** Top-level field of the first issue ("cover", "gallery", …), for jumping to it in the form. */
export function issueField(err: z.ZodError): string | undefined {
  const seg = err.issues[0]?.path[0];
  return typeof seg === "string" ? seg : undefined;
}
