import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Native / WASM server packages stay out of the bundle.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  experimental: {
    // Room for image uploads through Server Actions (each file is checked again server-side).
    serverActions: { bodySizeLimit: "12mb" },
  },
  images: {
    // Production uploads live on Vercel Blob.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  partialPrefetching: true,
  // Keep the dev-only Next badge away from the sound pill (bottom-left).
  devIndicators: { position: "top-left" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
