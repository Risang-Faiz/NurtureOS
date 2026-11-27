/**
 * Runs the database migrations (drizzle/*.sql) right before every PRODUCTION
 * build on Vercel, so the owner never has to run `npm run db:migrate` by hand.
 *
 * - Only when VERCEL_ENV is "production". Local builds and Preview
 *   deployments skip this (Preview has no database on purpose).
 * - Uses the direct (unpooled) Neon connection when Vercel provides one;
 *   falls back to DATABASE_URL.
 * - Already-applied migrations are skipped (tracked in drizzle.__drizzle_migrations,
 *   the same table `npm run db:migrate` uses), so running it on every deploy is safe.
 * - If a migration fails, the build stops here: Vercel keeps serving the
 *   previous version of the site, nothing half-deployed goes live.
 * - Never prints the connection string.
 */
import path from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

if (process.env.VERCEL_ENV !== "production") {
  console.log("[migrate] Not a Vercel production build: skipping database migrations.");
  process.exit(0);
}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] No DATABASE_URL in this environment: skipping database migrations.");
  process.exit(0);
}

const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: path.join(process.cwd(), "drizzle") });
  console.log("[migrate] Database is up to date.");
} catch (err) {
  console.error("[migrate] Migration failed, stopping the build so the live site stays as it is.");
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  await client.end({ timeout: 5 });
}
