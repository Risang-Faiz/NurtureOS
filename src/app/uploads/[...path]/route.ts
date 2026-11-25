/**
 * Serves locally uploaded images from .data/uploads — development only.
 * In production uploads live on Vercel Blob and this route always 404s.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOCAL_UPLOAD_DIR } from "@/lib/storage";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

export async function GET(_req: Request, ctx: RouteContext<"/uploads/[...path]">) {
  if (process.env.NODE_ENV !== "development") return new Response("Not found", { status: 404 });
  const { path: parts } = await ctx.params;
  const file = path.resolve(LOCAL_UPLOAD_DIR, ...parts);
  // Never serve anything outside the uploads folder.
  if (!file.startsWith(LOCAL_UPLOAD_DIR + path.sep)) return new Response("Not found", { status: 404 });
  const type = MIME[path.extname(file).slice(1).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });
  try {
    const data = await readFile(file);
    return new Response(new Uint8Array(data), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
