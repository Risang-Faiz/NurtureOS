/**
 * Generated placeholders, local dev uploads and SVGs skip Next's image
 * optimizer (they are already small, or served by our own route handlers).
 */
export const skipOptimizer = (url: string) =>
  url.startsWith("/placeholder/") || url.startsWith("/uploads/") || url.endsWith(".svg");
