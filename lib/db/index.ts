import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const LOCAL_FALLBACK = "file:./local.db";

// Turso in production. Falls back to a local SQLite file so `npm run dev` and
// `npm run build` work before any Turso credentials exist.
//
// The fallback used to be silent, which made a misrouted connection look like a
// schema bug: a script that loads .env.local *after* importing this module (ES
// imports are hoisted) would quietly land on a stale local.db and fail with
// "no such table: roadmaps". Announce the target so the failure names itself.
const url = process.env.TURSO_DATABASE_URL || LOCAL_FALLBACK;

if (!process.env.TURSO_DATABASE_URL) {
  console.warn(
    `[db] TURSO_DATABASE_URL is not set — using ${LOCAL_FALLBACK}. ` +
      `If you expected Turso, the env was not loaded before this module was imported.`
  );
} else if (process.env.NODE_ENV !== "production") {
  console.info(`[db] connected to ${url.replace(/\/\/.*@/, "//")}`);
}

const client = createClient({
  url,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
export type DB = typeof db;

/** Which database this process is actually talking to — useful in diagnostics. */
export const databaseUrl = url;
