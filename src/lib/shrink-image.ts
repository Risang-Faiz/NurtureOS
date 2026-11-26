/**
 * Shrinks a photo in the browser before /admin uploads it.
 *
 * Why: on Vercel a request body may be at most 4.5 MB, and phone photos are
 * often bigger. Pictures wider or taller than 2560 px, or heavier than 4 MB,
 * are redrawn on a canvas at most 2560 px on the long side and saved as WebP
 * (quality 0.86; JPEG if the browser can't write WebP). That keeps them sharp
 * on big screens and usually well under 2 MB. GIFs are left alone (redrawing
 * would drop the animation). The server still checks every file.
 */
export const SEND_LIMIT_BYTES = 4 * 1024 * 1024;
const MAX_SIDE = 2560;

function toBlob(canvas: HTMLCanvasElement, type: string, q: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
}

export async function shrinkForUpload(file: File): Promise<File> {
  if (file.type === "image/gif") return file;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    return file; // the browser can't read it; let the server decide
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size <= SEND_LIMIT_BYTES) {
    bmp.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bmp.close();
    return file;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();

  let blob = await toBlob(canvas, "image/webp", 0.86);
  if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.86);
  if (!blob || blob.size >= file.size) return file;
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + "." + ext, { type: blob.type });
}
