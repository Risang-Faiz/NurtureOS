import "server-only";
/**
 * Database connection — picked once per server process:
 *
 * 1. DATABASE_URL set      → hosted Postgres (Supabase / Neon) via postgres.js.
 * 2. development (or LOCAL_DB=1) → PGlite, a real Postgres in a local folder
 *    (.data/pglite). Migrations run and fake seed content is inserted on the
 *    first start, so the site and /admin work with zero setup. If the folder
 *    was left unreadable (dev server killed mid-write), it is moved aside to
 *    .data/pglite-broken-<time> and a fresh one is created. Only the dev server
 *    itself may open it: PGlite is single-process, and a second one corrupts it.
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
    // `next dev` runs generateStaticParams in a separate worker process. Two processes
    // writing to one PGlite folder overwrite each other's log and break the database, so
    // the worker uses the seed content; pages themselves are rendered by the main process.
    // (Next replaces the worker's env, so JEST_WORKER_ID is missing: go by its script name.)
    if (process.env.NODE_ENV === "development" && process.argv[1]?.endsWith("processChild.js")) return null;

    const { mkdirSync, existsSync } = await import("node:fs");
    const dir = path.join(process.cwd(), ".data", "pglite");
    mkdirSync(path.dirname(dir), { recursive: true }); // PGlite only creates the last folder
    try {
      return await openLocal(dir);
    } catch (err) {
      // A dev server killed mid-write (closing the terminal, a crash) can leave the
      // local test database unreadable. Keep the broken copy, start a fresh one.
      if (!existsSync(dir)) throw err;
      const aside = `${dir}-broken-${new Date().toISOString().replace(/[:.]/g, "-")}`;
      await moveAside(dir, aside);
      console.warn(`[db] Local database couldn't be opened; moved it to ${path.basename(aside)} and started a fresh one.`);
      return openLocal(dir);
    }
  }

  return null;
}

/**
 * Moves the broken database folder out of the way. A failed PGlite start can keep files
 * open, and Windows then refuses to rename the folder (EPERM), so fall back to moving
 * the files one by one, which it does allow.
 */
async function moveAside(from: string, to: string) {
  const { mkdirSync, readdirSync, renameSync, rmdirSync } = await import("node:fs");
  try {
    renameSync(from, to);
    return;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES") throw err;
  }
  const moveFiles = (src: string, dest: string) => {
    mkdirSync(dest, { recursive: true });
    for (const entry of readdirSync(src, { withFileTypes: true })) {
      const a = path.join(src, entry.name);
      const b = path.join(dest, entry.name);
      if (entry.isDirectory()) moveFiles(a, b);
      else renameSync(a, b);
    }
    rmdirSync(src);
  };
  moveFiles(from, to);
}

/** Opens (and migrates + seeds) the local PGlite database, closing it cleanly when the dev server stops. */
async function openLocal(dir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite(dir);
  try {
    const db = drizzle(client, { schema });
    await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
    const { seedIfEmpty } = await import("./seed");
    await seedIfEmpty(db as unknown as Db);
    // Ctrl+C / a normal stop: let PGlite finish writing before the process ends.
    const close = () => {
      client.close().finally(() => process.exit(0));
    };
    process.once("SIGINT", close);
    process.once("SIGTERM", close);
    return db as unknown as Db;
  } catch (err) {
    await client.close().catch(() => {});
    throw err;
  }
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
