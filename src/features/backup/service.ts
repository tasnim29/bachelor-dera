import { getTableName, sql } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { Db } from "@/db/types";

/** What a backup holds, in the order it has to be put back. */
export const SAVED = [
  schema.user,
  schema.messes,
  schema.memberships,
  schema.joinRequests,
  schema.auditLog,
  schema.meals,
  schema.bazarTrips,
  schema.bazarItems,
  schema.bazarDuties,
  schema.deposits,
  schema.bills,
  schema.billShares,
  schema.fixedBills,
  schema.rents,
  schema.reminderSettings,
];

/**
 * Left out because a backup travels by email: passwords, logins and device addresses.
 * Photos are left out for their size. After a restore, people choose a new password by email.
 */
export const LEFT_OUT = [
  schema.account,
  schema.session,
  schema.verification,
  schema.rateLimit,
  schema.profileImages,
  schema.pushDevices,
  schema.remindersSent,
];

/** Every saved table as JSON. One query, so nobody can change anything halfway through. */
export async function makeBackup(db: Db): Promise<string> {
  const parts = SAVED.map((table) => {
    const name = sql.raw(`'${getTableName(table)}'`);
    return sql`${name}, (select coalesce(json_agg(t), '[]') from ${table} t)`;
  });
  const [{ json }] = await db
    .select({ json: sql<string>`json_build_object(${sql.join(parts, sql`, `)})::text` })
    .from(sql`(values (1)) as one`);
  return json;
}
