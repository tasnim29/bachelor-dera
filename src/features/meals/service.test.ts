import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { changeMeal, getMonth, getUpcoming, setMyRange } from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });
const ok = { ok: true };
const no = (error: string) => ({ ok: false, error });
const today = "2026-12-20";
let green: Record<"rahim" | "karim", string>;
let salma: string;

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate audit_log, meals, memberships, messes, "user" cascade');
  await db.insert(schema.user).values(
    ["rahim", "karim", "salma"].map((id) => ({ id, name: id, username: id, email: `${id}@example.com` })),
  );
  const [a, b] = await db
    .insert(schema.messes)
    .values([{ name: "Green" }, { name: "Blue" }])
    .returning();
  const [rahim, karim, other] = await db
    .insert(schema.memberships)
    .values([
      { messId: a.id, userId: "rahim", role: "manager", joinedOn: "2026-12-01" },
      { messId: a.id, userId: "karim", joinedOn: "2026-12-11" },
      { messId: b.id, userId: "salma", role: "manager", joinedOn: "2026-12-01" },
    ])
    .returning();
  green = { rahim: rahim.id, karim: karim.id };
  salma = other.id;
});

const change = (actor: string, who: string, date: string, value: object) =>
  changeMeal(db, actor, who, date, value, today);

describe("changing meals", () => {
  it("counts everyone for lunch and dinner until they change something", async () => {
    const upcoming = (await getUpcoming(db, "karim", today))!;
    expect(upcoming.days).toHaveLength(7);
    expect(upcoming.days[0]).toMatchObject({ date: today, lunches: 2, dinners: 2 });
    expect(upcoming.away).toEqual([]);
  });

  it("changes only the part that was asked for", async () => {
    expect(await change("karim", green.karim, today, { lunch: false })).toEqual(ok);
    expect(await change("karim", green.karim, today, { guestDinner: 3 })).toEqual(ok);
    const [day] = (await getUpcoming(db, "rahim", today))!.days;
    expect(day).toMatchObject({ lunches: 1, dinners: 5 });
    const mine = (await getUpcoming(db, "karim", today))!.days[0].mine;
    expect(mine).toEqual({ lunch: false, dinner: true, guestLunch: 0, guestDinner: 3 });
  });

  it("lets members change only their own days, from today on", async () => {
    expect(await change("karim", green.rahim, today, { lunch: false })).toEqual(no("not-allowed"));
    expect(await change("karim", green.karim, "2026-12-19", { lunch: false })).toEqual(no("past-day"));
    expect(await db.select().from(schema.meals)).toEqual([]);
  });

  it("lets the manager fix past days and records it", async () => {
    expect(await change("rahim", green.karim, "2026-12-15", { dinner: false })).toEqual(ok);
    expect(await change("rahim", green.rahim, today, { dinner: false })).toEqual(ok);
    expect(await db.select().from(schema.auditLog)).toMatchObject([
      {
        actorId: "rahim",
        action: "meal.changed",
        before: { membershipId: green.karim, date: "2026-12-15", dinner: true },
        after: { dinner: false },
      },
    ]);
  });

  it("never reaches another mess, days before joining, or too far ahead", async () => {
    expect(await change("rahim", salma, today, { lunch: false })).toEqual(no("not-allowed"));
    expect(await change("rahim", green.karim, "2026-12-10", { lunch: false })).toEqual(no("bad-date"));
    expect(await change("rahim", green.rahim, "2027-03-01", { lunch: false })).toEqual(no("bad-date"));
  });

  it("the database refuses impossible guest numbers", async () => {
    await expect(change("karim", green.karim, today, { guestLunch: 21 })).rejects.toThrow();
  });
});

describe("going away", () => {
  it("turns a range off and back on, and keeps guests", async () => {
    await change("karim", green.karim, "2026-12-25", { guestLunch: 2 });
    expect(await setMyRange(db, "karim", "2026-12-24", "2027-01-02", false, today)).toEqual(ok);
    expect((await getUpcoming(db, "karim", today))!.away).toEqual([
      { from: "2026-12-24", to: "2027-01-02" },
    ]);
    expect(await setMyRange(db, "karim", "2026-12-25", "2026-12-25", true, today)).toEqual(ok);
    const upcoming = (await getUpcoming(db, "karim", today))!;
    expect(upcoming.away).toEqual([
      { from: "2026-12-24", to: "2026-12-24" },
      { from: "2026-12-26", to: "2027-01-02" },
    ]);
    expect(upcoming.days[5].mine).toMatchObject({ lunch: true, guestLunch: 2 });
  });

  it("refuses past days, backwards ranges and very long ones", async () => {
    const set = (from: string, to: string) => setMyRange(db, "karim", from, to, false, today);
    expect(await set("2026-12-19", "2026-12-22")).toEqual(no("past-day"));
    expect(await set("2026-12-24", "2026-12-22")).toEqual(no("bad-date"));
    expect(await set("2026-12-24", "2027-06-01")).toEqual(no("bad-date"));
  });
});

describe("the month", () => {
  it("adds up days lived here, up to today", async () => {
    await change("karim", green.karim, today, { lunch: false, guestDinner: 1 });
    const month = (await getMonth(db, "karim", undefined, today))!;
    // Rahim: 20 days x 2. Karim: 10 days x 2, minus a lunch, plus a guest.
    expect(month.people.map((p) => [p.username, p.total, p.isYou])).toEqual([
      ["rahim", 40, false],
      ["karim", 20, true],
    ]);
    expect(month.total).toBe(60);
    expect(month.rows[0].date).toBe(today);
    expect(month.rows.at(-1)).toMatchObject({ date: "2026-12-01", total: 2, days: [{}, null] });
    expect(month.canEdit).toBe(false);
  });

  it("keeps someone who left in the months they lived here", async () => {
    await db
      .update(schema.memberships)
      .set({ leftOn: "2026-12-12" })
      .where(eq(schema.memberships.id, green.karim));
    const month = (await getMonth(db, "rahim", "2026-12", today))!;
    expect(month.people[1]).toMatchObject({ username: "karim", total: 4 });
    const january = (await getMonth(db, "rahim", "2027-01", "2027-01-05"))!;
    expect(january.people.map((p) => p.username)).toEqual(["rahim"]);
    expect((await getUpcoming(db, "rahim", today))!.days[0].lunches).toBe(1);
  });

  it("ignores months outside the mess's life, and outsiders see nothing", async () => {
    expect((await getMonth(db, "rahim", "2026-11", today))?.month).toBe("2026-12");
    expect((await getMonth(db, "rahim", "2027-01", today))?.month).toBe("2026-12");
    await client.exec("update memberships set left_on = '2026-12-20' where user_id = 'salma'");
    expect(await getMonth(db, "salma", undefined, today)).toBeNull();
    expect(await getUpcoming(db, "salma", today)).toBeNull();
  });
});
