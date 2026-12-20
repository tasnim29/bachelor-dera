import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { deleteAccount } from "@/features/auth/delete-account";
import { getMonth, getUpcoming } from "@/features/meals/service";
import { getMoney, saveFixedBills, saveMoneySettings, saveTrip } from "@/features/money/service";
import { leaveMess, removeMember } from "./leaving";
import { answerRequest, getMyMess, handOverManager, listMesses, requestToJoin } from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });
const ok = { ok: true };
const no = (error: string) => ({ ok: false, error });
const today = "2027-02-10";
const ids = { mess: "", rahim: "", karim: "", salma: "", other: "" };

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate audit_log, verification, messes, "user" cascade');
  await db
    .insert(schema.user)
    .values(["rahim", "karim", "salma", "other"].map((id) => ({ id, name: id, username: id, email: `${id}@example.com` })));
  const [a, b] = await db.insert(schema.messes).values([{ name: "Green" }, { name: "Blue" }]).returning();
  const people = await db
    .insert(schema.memberships)
    .values([
      { messId: a.id, userId: "rahim", role: "manager", joinedOn: "2026-11-01" },
      { messId: a.id, userId: "karim", joinedOn: "2026-11-01" },
      { messId: a.id, userId: "salma", joinedOn: "2027-02-03" },
      { messId: b.id, userId: "other", role: "manager", joinedOn: "2026-11-01" },
    ])
    .returning();
  Object.assign(ids, { mess: a.id }, Object.fromEntries(people.map((p) => [p.userId, p.id])));
});

const mealsOf = async (name: string, month: string) =>
  (await getMonth(db, "rahim", month, today))!.people.find((p) => p.name === name)?.total;

describe("removing someone", () => {
  it("is only for the manager, only in their own mess, and never themselves", async () => {
    expect(await removeMember(db, "karim", ids.salma, today, today)).toEqual(no("not-manager"));
    expect(await removeMember(db, "other", ids.karim, today, today)).toEqual(no("member-gone"));
    expect(await removeMember(db, "rahim", ids.rahim, today, today)).toEqual(no("member-gone"));
    expect((await getMyMess(db, "rahim"))!.members).toHaveLength(3);
  });

  it("stops their meals after the last day and keeps the ones before", async () => {
    await db.insert(schema.meals).values({ membershipId: ids.karim, date: "2027-02-12", lunch: true, dinner: true });
    expect(await removeMember(db, "rahim", ids.karim, "2027-02-05", today)).toEqual(ok);
    expect(await getMyMess(db, "karim")).toBeNull();
    expect(await mealsOf("karim", "2027-02")).toBe(10);
    expect(await mealsOf("karim", "2027-01")).toBe(62);
    expect(await db.select().from(schema.meals)).toEqual([]);
    expect(await db.select().from(schema.auditLog)).toMatchObject([{ actorId: "rahim", action: "member.removed" }]);
  });

  it("with a last day last month, leaves them out of this month's bills", async () => {
    await saveMoneySettings(db, "rahim", { usesBills: true });
    const bills = [{ kind: "gas" as const, name: null, amountPaisa: 120_000 }];
    expect(await saveFixedBills(db, "rahim", { month: "2027-01", bills }, today)).toEqual(ok);
    expect(await removeMember(db, "rahim", ids.karim, "2027-01-31", today)).toEqual(ok);
    const sharing = async (month: string) => {
      const { people, bills } = (await getMoney(db, "rahim", month, today))!;
      return bills[0].shares.map((s) => people.find((p) => p.id === s.membershipId)!.name);
    };
    expect(await sharing("2027-01")).toEqual(["karim", "rahim"]);
    expect(await sharing("2027-02")).toEqual(["rahim", "salma"]);
  });

  it("refuses a last day in the future, before they joined, or before last month", async () => {
    expect(await removeMember(db, "rahim", ids.karim, "2027-02-11", today)).toEqual(no("bad-last-day"));
    expect(await removeMember(db, "rahim", ids.salma, "2027-02-02", today)).toEqual(no("bad-last-day"));
    expect(await removeMember(db, "rahim", ids.karim, "2026-12-31", today)).toEqual(no("bad-last-day"));
  });

  it("refuses when money after the last day would drop out of the hisab", async () => {
    const items = [{ category: "fish" as const, name: null, amountPaisa: 50_000, quantityMilli: null }];
    const trip = { date: "2027-02-08", shopperId: ids.karim, paidFrom: "shopper" as const, items };
    expect(await saveTrip(db, "rahim", null, trip, today)).toEqual(ok);
    expect(await removeMember(db, "rahim", ids.karim, "2027-02-07", today)).toEqual(no("money-after"));
    expect(await removeMember(db, "rahim", ids.karim, "2027-02-08", today)).toEqual(ok);
    expect((await getMoney(db, "rahim", "2027-02", today))!.bazarPaisa).toBe(50_000);
  });

  it("frees their later bazar days only", async () => {
    await db
      .insert(schema.bazarDuties)
      .values(["2027-02-09", "2027-02-11"].map((date) => ({ messId: ids.mess, date, membershipId: ids.karim })));
    await removeMember(db, "rahim", ids.karim, today, today);
    expect((await db.select().from(schema.bazarDuties)).map((d) => d.date)).toEqual(["2027-02-09"]);
  });
});

describe("leaving", () => {
  it("makes today the last day, and today's meals are still cooked", async () => {
    expect(await leaveMess(db, "karim", today)).toEqual(ok);
    const [now, tomorrow] = (await getUpcoming(db, "rahim", today))!.days;
    expect([now.lunches, tomorrow.lunches]).toEqual([3, 2]);
    expect(await leaveMess(db, "karim", today)).toEqual(no("member-gone"));
  });

  it("makes a manager hand over first", async () => {
    expect(await leaveMess(db, "rahim", today)).toEqual(no("hand-over-first"));
    await handOverManager(db, "rahim", ids.karim);
    expect(await leaveMess(db, "rahim", today)).toEqual(ok);
    expect((await getMyMess(db, "karim"))!.role).toBe("manager");
  });

  it("closes a mess when the last one leaves", async () => {
    const blue = (await getMyMess(db, "other"))!.id;
    await leaveMess(db, "karim", today);
    await requestToJoin(db, "karim", blue);
    expect(await leaveMess(db, "other", today)).toEqual(ok);
    expect((await listMesses(db)).map((m) => m.name)).toEqual(["Green"]);
    expect(await db.select().from(schema.joinRequests)).toEqual([]);
    expect(await requestToJoin(db, "karim", blue)).toEqual(no("mess-not-found"));
  });
});

describe("coming back", () => {
  async function comeBack() {
    await requestToJoin(db, "karim", ids.mess);
    const [request] = (await getMyMess(db, "rahim"))!.requests;
    expect(await answerRequest(db, "rahim", request.id, true, today)).toEqual(ok);
    return db
      .select()
      .from(schema.memberships)
      .where(eq(schema.memberships.userId, "karim"))
      .orderBy(schema.memberships.joinedOn);
  }

  it("in the same month continues the old stay, without meals for the days away", async () => {
    await removeMember(db, "rahim", ids.karim, "2027-02-05", today);
    expect(await comeBack()).toMatchObject([{ id: ids.karim, leftOn: null, role: "member" }]);
    expect(await mealsOf("karim", "2027-02")).toBe(12);
  });

  it("on the same day changes nothing", async () => {
    await leaveMess(db, "karim", today);
    expect(await comeBack()).toHaveLength(1);
    expect(await mealsOf("karim", "2027-02")).toBe(20);
  });

  it("in a later month starts a new stay", async () => {
    await removeMember(db, "rahim", ids.karim, "2027-01-31", today);
    expect((await comeBack()).map((m) => [m.joinedOn, m.leftOn])).toEqual([
      ["2026-11-01", "2027-01-31"],
      [today, null],
    ]);
  });
});

describe("deleting an account", () => {
  const login = (userId: string) =>
    db
      .insert(schema.account)
      .values({ id: userId, accountId: userId, providerId: "credential", userId, password: "hash" });
  const find = async (id: string) => (await db.select().from(schema.user).where(eq(schema.user.id, id)))[0];

  it("needs them to leave first", async () => {
    await login("karim");
    expect(await deleteAccount(db, "karim")).toBe("in-mess");
    expect(await db.select().from(schema.account)).toHaveLength(1);
  });

  it("keeps only the name when they lived in a mess, and frees the email and username", async () => {
    await login("karim");
    await db
      .insert(schema.verification)
      .values({ id: "v", identifier: "reset-password:x", value: "karim", expiresAt: new Date() });
    await leaveMess(db, "karim", today);
    expect(await deleteAccount(db, "karim")).toBe("deleted");
    const left = await find("karim");
    expect(left).toMatchObject({ name: "karim", image: null, displayUsername: null });
    expect(left.email).toMatch(/@deleted\.invalid$/);
    expect(left.username).toMatch(/^gone_\w{15}$/);
    expect(await db.select().from(schema.account)).toEqual([]);
    expect(await db.select().from(schema.verification)).toEqual([]);
    expect(await mealsOf("karim", "2027-01")).toBe(62);
  });

  it("removes everything when they never lived in a mess", async () => {
    await db.insert(schema.user).values({ id: "new", name: "New", username: "new", email: "new@example.com" });
    await login("new");
    await requestToJoin(db, "new", ids.mess);
    expect(await deleteAccount(db, "new")).toBe("deleted");
    expect(await find("new")).toBeUndefined();
    expect(await db.select().from(schema.joinRequests)).toEqual([]);
    expect(await deleteAccount(db, "new")).toBe("not-found");
  });
});
