import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { eachDay } from "@/lib/dates";
import { changeDuty, getSchedule, makeSchedule, shareDays, turnsFrom, type Duty } from "./duties";

const client = new PGlite();
const db = drizzle(client, { schema });
const ok = { ok: true };
const no = (error: string) => ({ ok: false, error });
const today = "2026-12-20";
let mess: string[];
let outsider: string;

const counts = (duties: Duty[], people: string[]) =>
  people.map((id) => duties.filter((d) => d.membershipId === id).length);

describe("sharing out days", () => {
  const six = ["a", "b", "c", "d", "e", "f"];

  it.each([1, 2, 3, 5])("gives six people five days each of thirty, %i in a row", (inARow) => {
    const days = eachDay("2026-11-01", "2026-11-30");
    const duties = shareDays(days, six, inARow);
    expect(duties.map((d) => d.date)).toEqual(days);
    expect(counts(duties, six)).toEqual([5, 5, 5, 5, 5, 5]);
  });

  it("never gives anyone more than one extra day", () => {
    expect(counts(shareDays(eachDay("2026-12-01", "2026-12-31"), six, 2), six)).toEqual([6, 5, 5, 5, 5, 5]);
    expect(counts(shareDays(eachDay("2026-12-30", "2026-12-31"), six, 3), six)).toEqual([1, 1, 0, 0, 0, 0]);
  });

  it("takes turns in order", () => {
    const duties = shareDays(eachDay("2026-12-01", "2026-12-06"), ["a", "b"], 2);
    expect(duties.map((d) => d.membershipId).join("")).toBe("aabbab");
  });
});

describe("turns", () => {
  const duties = ["a", "a", "a", "b", "a"].map((membershipId, i) => ({ date: `2026-12-${18 + i}`, membershipId }));

  it("keeps the whole turn someone is in the middle of", () => {
    expect(turnsFrom(duties, today)).toEqual([
      { membershipId: "a", days: ["2026-12-18", "2026-12-19", "2026-12-20"] },
      { membershipId: "b", days: ["2026-12-21"] },
      { membershipId: "a", days: ["2026-12-22"] },
    ]);
  });

  it("leaves out finished turns, and doesn't join days with a gap", () => {
    expect(turnsFrom(duties, "2026-12-22")).toHaveLength(1);
    expect(turnsFrom([duties[0], duties[2]], "2026-12-18")).toHaveLength(2);
    expect(turnsFrom([], today)).toEqual([]);
  });
});

describe("the mess's schedule", () => {
  beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
  afterAll(() => client.close());
  beforeEach(async () => {
    await client.exec('truncate audit_log, bazar_duties, memberships, messes, "user" cascade');
    const names = ["rahim", "karim", "jamal", "salma"];
    await db.insert(schema.user).values(
      names.map((id) => ({ id, name: id, username: id, email: `${id}@example.com` })),
    );
    const [a, b] = await db
      .insert(schema.messes)
      .values([{ name: "Green" }, { name: "Blue" }])
      .returning();
    const rows = await db
      .insert(schema.memberships)
      .values(
        names.map((userId) => ({
          userId,
          messId: userId === "salma" ? b.id : a.id,
          role: userId === "rahim" || userId === "salma" ? ("manager" as const) : ("member" as const),
          joinedOn: "2026-12-01",
        })),
      )
      .returning();
    mess = rows.slice(0, 3).map((r) => r.id);
    outsider = rows[3].id;
  });

  const make = (who: string, month = "2026-12", memberIds = mess) =>
    makeSchedule(db, who, { month, memberIds, inARow: 1 }, today);
  const see = async (who = "karim") => (await getSchedule(db, who, today))!.months.map((m) => m.duties);

  it("is made by the manager for the rest of this month, or for next month", async () => {
    expect(await make("karim")).toEqual(no("not-allowed"));
    expect(await make("rahim")).toEqual(ok);
    expect(await make("rahim", "2027-01")).toEqual(ok);
    expect(await make("rahim", "2027-02")).toEqual(no("bad-date"));
    const [december, january] = await see();
    expect(december).toHaveLength(12);
    expect(december[0].date).toBe(today);
    expect(counts(december, mess)).toEqual([4, 4, 4]);
    expect(january).toHaveLength(31);
    expect(await see("salma")).toEqual([[], []]);
  });

  it("gives the extra day to whoever has had the fewest", async () => {
    await make("rahim");
    const [december] = await see();
    const karims = december.find((d) => d.membershipId === mess[1])!;
    await changeDuty(db, "rahim", { ...karims, membershipId: mess[0] }, today);
    await make("rahim", "2027-01");
    expect(counts((await see())[1], mess)).toEqual([10, 11, 10]);
  });

  it("replaces a schedule instead of adding to it", async () => {
    await make("rahim");
    expect(await make("rahim", "2026-12", mess.slice(1))).toEqual(ok);
    expect(counts((await see())[0], mess)).toEqual([0, 6, 6]);
  });

  it("lets only the manager swap a day, from today on, within the mess", async () => {
    await make("rahim");
    const [first] = (await see())[0];
    const swap = (who: string, date: string, membershipId: string) =>
      changeDuty(db, who, { date, membershipId }, today);
    expect(await swap("karim", today, mess[1])).toEqual(no("not-allowed"));
    expect(await swap("rahim", "2026-12-19", mess[1])).toEqual(no("bad-date"));
    expect(await swap("rahim", today, outsider)).toEqual(no("bad-person"));
    expect(await swap("salma", today, outsider)).toEqual(no("not-found"));
    const other = mess.find((id) => id !== first.membershipId)!;
    expect(await swap("rahim", today, other)).toEqual(ok);
    expect((await see())[0][0]).toEqual({ date: today, membershipId: other });
    expect((await db.select().from(schema.auditLog)).map((r) => r.action).sort()).toEqual([
      "schedule.changed",
      "schedule.made",
    ]);
  });

  it("refuses people from another mess, or nobody", async () => {
    expect(await make("rahim", "2026-12", [outsider])).toEqual(no("bad-person"));
    expect(await make("rahim", "2026-12", [])).toEqual(no("bad-person"));
  });
});
