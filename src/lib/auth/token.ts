/**
 * Session token: a JWT (HS256) signed with SESSION_SECRET, stored in an
 * httpOnly cookie. Works in both the Proxy and the server (jose, no Node APIs).
 * Fails closed: a missing or short secret means nobody is signed in.
 */
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "polaris_session";
export const SESSION_DAYS = 7;

function secretKey(): Uint8Array | null {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) return null;
  return new TextEncoder().encode(s);
}

export async function signSession(email: string): Promise<string> {
  const key = secretKey();
  if (!key) throw new Error("SESSION_SECRET is missing or shorter than 32 characters.");
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key);
}

/** Returns the signed-in email, or null for a missing / forged / expired token. */
export async function verifySession(token: string | undefined): Promise<string | null> {
  const key = secretKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function ownerEmail(): string | null {
  const e = process.env.OWNER_EMAIL?.trim().toLowerCase();
  return e ? e : null;
}
