import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/** Any Postgres connection with our schema: the app's, or the in-memory one used by tests. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** Name of the unique constraint an error broke, or null if it was some other error. */
export function brokenUniqueConstraint(error: unknown): string | null {
  for (let e = error; e instanceof Error; e = e.cause) {
    const pg = e as { code?: string; constraint?: string; constraint_name?: string };
    if (pg.code === "23505") return pg.constraint_name ?? pg.constraint ?? "";
  }
  return null;
}
