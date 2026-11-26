/**
 * Proxy: first gate for /admin and /preview. No valid session cookie → redirect to /login.
 * This is only the fast, optimistic check; every admin page and Server Action
 * checks the owner again on the server (src/lib/auth/dal.ts).
 */
import { NextResponse, type NextRequest } from "next/server";
import { ownerEmail, SESSION_COOKIE, verifySession } from "@/lib/auth/token";

export async function proxy(request: NextRequest) {
  const email = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!email || email !== ownerEmail()) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/preview/:path*"],
};
