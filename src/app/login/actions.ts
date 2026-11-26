"use server";
/**
 * Owner sign-in. Generic error messages (never says which part was wrong),
 * password check always runs (no timing hint), and at most 5 failed attempts
 * per client per 15 minutes (counted in the database, keyed by a hash).
 */
import { createHash } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { endSession, startSession } from "@/lib/auth/dal";
import { verifyPassword } from "@/lib/auth/password";
import { ownerEmail } from "@/lib/auth/token";

export type LoginState = { error?: string };

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 5;

async function clientKey() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return createHash("sha256").update(`${ip}|${process.env.SESSION_SECRET ?? ""}`).digest("hex");
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const owner = ownerEmail();
  const hash = process.env.OWNER_PASSWORD_HASH;
  if (!owner || !hash || (process.env.SESSION_SECRET ?? "").length < 32) {
    return { error: "Admin isn't set up yet. Add OWNER_EMAIL, OWNER_PASSWORD_HASH and SESSION_SECRET (see .env.example)." };
  }

  const db = await getDb();
  const key = await clientKey();
  if (db) {
    const since = new Date(Date.now() - WINDOW_MS);
    // Old failures no longer count; drop them so the table stays small.
    await db.delete(schema.loginAttempts).where(lt(schema.loginAttempts.at, since));
    const recent = await db
      .select({ id: schema.loginAttempts.id })
      .from(schema.loginAttempts)
      .where(and(eq(schema.loginAttempts.key, key), gt(schema.loginAttempts.at, since)));
    if (recent.length >= MAX_FAILS) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  }

  const passwordOk = await verifyPassword(password, hash);
  if (!passwordOk || email !== owner) {
    if (db) await db.insert(schema.loginAttempts).values({ key });
    return { error: "Email or password is incorrect." };
  }

  if (db) await db.delete(schema.loginAttempts).where(eq(schema.loginAttempts.key, key));
  await startSession(owner);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/login");
}
