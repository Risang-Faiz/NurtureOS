import "server-only";
/**
 * Image storage for /admin uploads.
 * - BLOB_READ_WRITE_TOKEN set → Vercel Blob (public URLs, production).
 * - development              → files in .data/uploads, served by /uploads/[...path].
 * Every upload is checked here on the server: type allow-list, size limit,
 * real dimensions read from the file (also used for layout without jumps).
 */
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { imageSize } from "image-size";
import type { ImageAsset } from "@/content/types";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

export async function storeImage(file: File, folder: "projects" | "profile", alt: string): Promise<ImageAsset> {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Only JPG, PNG, WebP, AVIF or GIF images.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("Image is larger than 10 MB.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  let width = 0;
  let height = 0;
  try {
    const size = imageSize(bytes);
    width = size.width ?? 0;
    height = size.height ?? 0;
  } catch {
    throw new Error("That file doesn't look like a valid image.");
  }
  if (!width || !height) throw new Error("Couldn't read the image size.");

  const name = `${folder}/${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(name, Buffer.from(bytes), { access: "public", contentType: file.type });
    return { url: blob.url, alt, width, height };
  }

  if (process.env.NODE_ENV === "development") {
    const dest = path.join(LOCAL_UPLOAD_DIR, name);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, bytes);
    return { url: `/uploads/${name}`, alt, width, height };
  }

  throw new Error("No image storage configured (set BLOB_READ_WRITE_TOKEN).");
}
