import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";
import { databaseUrl } from "./url";

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { sql?: postgres.Sql };
const sql =
  globalForDb.sql ??
  postgres(
    databaseUrl(env.DATABASE_URL),
    // Vercel may run several copies of the app, so each keeps few connections and gives them back.
    process.env.VERCEL ? { max: 5, idle_timeout: 20, prepare: false } : {},
  );
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;

export const db = drizzle(sql, { schema });
