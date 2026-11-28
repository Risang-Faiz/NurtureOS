"use server";
/**
 * The one public write on the site: a visitor hangs a star in the sky at the
 * Ending (it shines on the secret night page).
 *
 * Safe by design:
 * - Only two numbers come in, both checked to be inside the sky (0…1).
 * - One star per visitor per day: the row's unique `key` is a one-way hash of
 *   (IP, UTC day, a server secret). The IP itself is never stored, and keys
 *   from different days can't be linked.
 * - At most MAX_STARS rows are kept; the oldest are removed first.
 * - Only works while both the secret page and visitor stars are switched on.
 */
import { createHash } from "node:crypto";
import { desc, lte } from "drizzle-orm";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { getSettings, MAX_STARS, STARS_TAG } from "@/content";
import { getDb, schema } from "@/db";

export type LeaveStarResult = { ok: true } | { error: "off" | "already" | "bad" };

const inSky = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1;

export async function leaveStar(x: unknown, y: unknown): Promise<LeaveStarResult> {
  if (!inSky(x) || !inSky(y)) return { error: "bad" };
  const settings = await getSettings();
  if (!settings.starsEnabled || !settings.secretEnabled) return { error: "off" };
  const db = await getDb();
  if (!db) return { error: "off" };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const day = new Date().toISOString().slice(0, 10);
  const key = createHash("sha256").update(`star|${ip}|${day}|${process.env.SESSION_SECRET ?? ""}`).digest("hex");

  const added = await db
    .insert(schema.wishStars)
    .values({ x, y, key })
    .onConflictDoNothing({ target: schema.wishStars.key })
    .returning({ id: schema.wishStars.id });
  if (added.length === 0) return { error: "already" };

  // Keep the sky to MAX_STARS: drop everything older than the newest MAX_STARS.
  const [cut] = await db
    .select({ id: schema.wishStars.id })
    .from(schema.wishStars)
    .orderBy(desc(schema.wishStars.id))
    .offset(MAX_STARS)
    .limit(1);
  if (cut) await db.delete(schema.wishStars).where(lte(schema.wishStars.id, cut.id));

  updateTag(STARS_TAG);
  return { ok: true };
}
