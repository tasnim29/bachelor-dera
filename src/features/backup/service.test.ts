import { PGlite } from "@electric-sql/pglite";
import { getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { LEFT_OUT, makeBackup, SAVED } from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());

it("decides about every table, so a new one can't be forgotten", () => {
  const all = Object.values(schema).filter((table) => is(table, PgTable));
  expect([...SAVED, ...LEFT_OUT].map(getTableName).sort()).toEqual(all.map(getTableName).sort());
});

it("holds the data but no passwords, and can be put back exactly", async () => {
  await db.insert(schema.user).values({ id: "u", name: "রহিম", username: "rahim", email: "rahim@example.com" });
  await db.insert(schema.account).values({ id: "a", accountId: "u", providerId: "credential", userId: "u", password: "a-secret-hash" });
  const [mess] = await db.insert(schema.messes).values({ name: "Green" }).returning();
  const [member] = await db
    .insert(schema.memberships)
    .values({ messId: mess.id, userId: "u", role: "manager", joinedOn: "2027-01-01" })
    .returning();
  await db.insert(schema.rents).values({ membershipId: member.id, fromMonth: "2027-01-01", amountPaisa: 230_000 });

  const backup = await makeBackup(db);
  expect(backup).not.toContain("a-secret-hash");
  const tables: Record<string, object[]> = JSON.parse(backup);
  expect(tables.rents).toHaveLength(1);

  await client.exec('truncate "user", messes cascade');
  for (const [name, rows] of Object.entries(tables)) {
    await client.query(`insert into "${name}" select * from json_populate_recordset(null::"${name}", $1)`, [JSON.stringify(rows)]);
  }
  expect(JSON.parse(await makeBackup(db))).toEqual(tables);
});
