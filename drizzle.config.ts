import { defineConfig } from "drizzle-kit";

/**
 * `npm run db:generate` writes SQL migrations to ./drizzle from src/db/schema.ts.
 * `npm run db:migrate` applies them to DATABASE_URL (production Postgres).
 * Local development (PGlite) applies the same migrations automatically on start.
 */
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
