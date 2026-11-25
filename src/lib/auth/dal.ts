import "server-only";
/**
 * Data Access Layer for auth: the single place that answers "is this the
 * owner?". Every /admin page and every admin Server Action calls one of these,
 * on the server, no matter what the Proxy or the UI already checked.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ownerEmail, SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from "./token";

async function currentOwner(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const email = await verifySession(token);
  const owner = ownerEmail();
  return email && owner && email === owner ? email : null;
}

/** For admin pages: the owner's email, or a redirect to /login. */
export async function requireOwner(): Promise<string> {
  const email = await currentOwner();
  if (!email) redirect("/login");
  return email;
}

/** For Server Actions: throws when the caller is not the owner. */
export async function assertOwner(): Promise<string> {
  const email = await currentOwner();
  if (!email) throw new Error("Not authorised");
  return email;
}

export async function startSession(email: string) {
  (await cookies()).set(SESSION_COOKIE, await signSession(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
