import "server-only";
/**
 * Database connection — picked once per server process:
 *
 * 1. DATABASE_URL set      → hosted Postgres (Supabase / Neon) via postgres.js.
 * 2. development (or LOCAL_DB=1) → PGlite, a real Postgres in a local folder
 *    (.data/pglite). Migrations run and fake seed content is inserted on the
 *    first start, so the site and /admin work with zero setup.
 * 3. otherwise             → null: the site falls back to the read-only seed
 *    content and /admin explains that no database is configured.
 */
import path from "node:path";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

type Holder = { db: Promise<Db | null> | null };
const g = globalThis as typeof globalThis & { __polarisDb?: Holder };
const holder: Holder = (g.__polarisDb ??= { db: null }); // survives dev hot reloads

async function connect(): Promise<Db | null> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    // prepare:false keeps it compatible with transaction poolers (Supabase/Neon).
    const client = postgres(url, { prepare: false, max: 5 });
    return drizzlePg(client, { schema }) as unknown as Db;
  }

  if (process.env.NODE_ENV === "development" || process.env.LOCAL_DB === "1") {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const { mkdirSync } = await import("node:fs");
    const dir = path.join(process.cwd(), ".data", "pglite");
    mkdirSync(path.dirname(dir), { recursive: true }); // PGlite only creates the last folder
    const client = new PGlite(dir);
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    const { seedIfEmpty } = await import("./seed");
    await seedIfEmpty(db as unknown as Db);
    return db as unknown as Db;
  }

  return null;
}

/** The database, or null when none is configured (read-only seed mode). */
export function getDb(): Promise<Db | null> {
  holder.db ??= connect().catch((err) => {
    holder.db = null; // allow a retry on the next call
    throw err;
  });
  return holder.db;
}

export { schema };
