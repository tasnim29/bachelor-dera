import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import {
  deleteBill,
  deleteDeposit,
  deleteTrip,
  getMoney,
  saveBill,
  saveDeposit,
  saveFixedBills,
  saveMoneySettings,
  saveRents,
  saveTrip,
  type Line,
  type PaidFrom,
} from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });
const ok = { ok: true };
const no = (error: string) => ({ ok: false, error });
const today = "2026-12-20";
const ids = { rahim: "", karim: "", salma: "" };

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate audit_log, bazar_trips, deposits, bills, memberships, messes, "user" cascade');
  await db.insert(schema.user).values(
    ["rahim", "karim", "salma"].map((id) => ({ id, name: id, username: id, email: `${id}@example.com` })),
  );
  const [a, b] = await db
    .insert(schema.messes)
    .values([{ name: "Green", usesBills: true }, { name: "Blue" }])
    .returning();
  const [rahim, karim, salma] = await db
    .insert(schema.memberships)
    .values([
      { messId: a.id, userId: "rahim", role: "manager", joinedOn: "2026-11-01" },
      { messId: a.id, userId: "karim", joinedOn: "2026-12-11" },
      { messId: b.id, userId: "salma", role: "manager", joinedOn: "2026-11-01" },
    ])
    .returning();
  Object.assign(ids, { rahim: rahim.id, karim: karim.id, salma: salma.id });
});

type Who = keyof typeof ids;
const rice: Line = { category: "rice", name: null, amountPaisa: 650_00, quantityMilli: 10_000 };
const fish: Line = { category: "fish", name: "Rui", amountPaisa: 800_00, quantityMilli: null };
const trip = (shopper: Who, date = today, items = [rice, fish], paidFrom: PaidFrom = "mess") => ({
  date,
  shopperId: ids[shopper],
  paidFrom,
  items,
});
const money = async (who: Who, month?: string) => (await getMoney(db, who, month, today))!;
const actions = async () =>
  (await db.select().from(schema.auditLog).orderBy(schema.auditLog.createdAt)).map((row) => row.action);

describe("bazar", () => {
  it("lets a member add a trip that everyone in the mess sees", async () => {
    expect(await saveTrip(db, "karim", null, trip("karim"), today)).toEqual(ok);
    const seen = await money("rahim");
    expect(seen).toMatchObject({ bazarPaisa: 1450_00, deposits: [] });
    expect(seen.byCategory).toEqual([
      { category: "fish", amountPaisa: 800_00 },
      { category: "rice", amountPaisa: 650_00 },
    ]);
    expect(seen.trips).toMatchObject([{ items: [rice, fish], totalPaisa: 1450_00, canEdit: true }]);
    expect(await money("salma")).toMatchObject({ bazarPaisa: 0, trips: [] });
    expect(await actions()).toEqual(["bazar.added"]);
  });

  it("remembers when the shopper paid", async () => {
    await saveTrip(db, "karim", null, trip("karim", today, [rice], "shopper"), today);
    const seen = await money("rahim");
    expect(seen.trips).toMatchObject([{ paidFrom: "shopper", shopperId: ids.karim }]);
    expect(seen.deposits).toEqual([]);
  });

  it("takes one total for a store's bill", async () => {
    const store: Line = { category: "store", name: "Bhai Bhai Store", amountPaisa: 2340_00, quantityMilli: null };
    expect(await saveTrip(db, "karim", null, trip("karim", today, [store]), today)).toEqual(ok);
    expect((await money("karim")).bazarPaisa).toBe(2340_00);
  });

  it("keeps members to their own trips, and the manager free to fix any", async () => {
    expect(await saveTrip(db, "karim", null, trip("rahim"), today)).toEqual(no("not-allowed"));
    await saveTrip(db, "rahim", null, trip("rahim"), today);
    const [first] = (await money("karim")).trips;
    expect(first.canEdit).toBe(false);
    expect(await saveTrip(db, "karim", first.id, trip("karim"), today)).toEqual(no("not-allowed"));
    expect(await deleteTrip(db, "karim", first.id)).toEqual(no("not-allowed"));
    expect(await saveTrip(db, "rahim", first.id, trip("karim"), today)).toEqual(ok);
    expect(await deleteTrip(db, "rahim", first.id)).toEqual(ok);
    expect((await money("rahim")).trips).toEqual([]);
    expect(await actions()).toEqual(["bazar.added", "bazar.changed", "bazar.deleted"]);
  });

  it("refuses the future, and days before the shopper moved in", async () => {
    expect(await saveTrip(db, "karim", null, trip("karim", "2026-12-21"), today)).toEqual(no("bad-date"));
    expect(await saveTrip(db, "karim", null, trip("karim", "2026-12-10"), today)).toEqual(no("bad-date"));
  });

  it("never reaches into another mess", async () => {
    await saveTrip(db, "rahim", null, trip("rahim"), today);
    const [theirs] = (await money("rahim")).trips;
    expect(await saveTrip(db, "salma", theirs.id, trip("salma"), today)).toEqual(no("not-found"));
    expect(await deleteTrip(db, "salma", theirs.id)).toEqual(no("not-found"));
    expect(await saveTrip(db, "rahim", null, trip("salma"), today)).toEqual(no("bad-person"));
  });

  it("shows each month on its own", async () => {
    await saveTrip(db, "rahim", null, trip("rahim", "2026-11-30"), today);
    expect((await money("rahim")).bazarPaisa).toBe(0);
    const november = await money("rahim", "2026-11");
    expect(november).toMatchObject({ month: "2026-11", bazarPaisa: 1450_00 });
    expect(november.people.map((p) => p.name)).toEqual(["rahim"]);
  });
});

describe("deposits", () => {
  const give = { date: "2026-12-01", amountPaisa: 3000_00 };

  it("can be added by anyone, but changed only by whoever added it and the manager", async () => {
    const rahims = { ...give, membershipId: ids.rahim };
    expect(await saveDeposit(db, "karim", null, rahims, today)).toEqual(ok);
    const [karimAdded] = (await money("karim")).deposits;
    expect(karimAdded).toMatchObject({ addedBy: "karim", canEdit: true });
    expect(await saveDeposit(db, "karim", karimAdded.id, { ...rahims, amountPaisa: 5 }, today)).toEqual(ok);
    expect(await deleteDeposit(db, "rahim", karimAdded.id)).toEqual(ok);
    await db.delete(schema.auditLog);

    const karims = { ...give, membershipId: ids.karim };
    expect(await saveDeposit(db, "rahim", null, karims, today)).toEqual(ok);
    const [added] = (await money("karim")).deposits;
    expect(added).toMatchObject({ ...karims, addedBy: "rahim", canEdit: false });
    expect(await saveDeposit(db, "karim", added.id, karims, today)).toEqual(no("not-allowed"));
    expect(await saveDeposit(db, "rahim", added.id, { ...karims, amountPaisa: 1 }, today)).toEqual(ok);
    expect(await deleteDeposit(db, "karim", added.id)).toEqual(no("not-allowed"));
    expect(await deleteDeposit(db, "salma", added.id)).toEqual(no("not-found"));
    expect(await deleteDeposit(db, "rahim", added.id)).toEqual(ok);
    expect(await actions()).toEqual(["deposit.added", "deposit.changed", "deposit.deleted"]);
  });

  it("need someone from this mess who lived here that month", async () => {
    const outsider = { ...give, membershipId: ids.salma };
    expect(await saveDeposit(db, "rahim", null, outsider, today)).toEqual(no("bad-person"));
    const early = { date: "2026-11-30", amountPaisa: 1, membershipId: ids.karim };
    expect(await saveDeposit(db, "rahim", null, early, today)).toEqual(no("bad-date"));
  });
});

describe("bills", () => {
  const wifi = { date: today, kind: "wifi" as const, name: null, amountPaisa: 1000_01, paidBy: null };

  it("split exactly between the chosen people and stay out of bazar", async () => {
    const both = { ...wifi, memberIds: [ids.karim, ids.rahim] };
    expect(await saveBill(db, "rahim", null, both, today)).toEqual(ok);
    const seen = await money("karim");
    expect(seen.bazarPaisa).toBe(0);
    expect(seen.bills[0].shares.map((s) => s.amountPaisa).sort()).toEqual([500_00, 500_01]);

    const { id } = seen.bills[0];
    expect(seen.bills[0]).toMatchObject({ addedBy: "rahim", canEdit: false });
    expect(await saveBill(db, "karim", id, both, today)).toEqual(no("not-allowed"));
    expect(await deleteBill(db, "karim", id)).toEqual(no("not-allowed"));
    expect(await saveBill(db, "rahim", id, { ...wifi, memberIds: [ids.rahim] }, today)).toEqual(ok);
    expect((await money("karim")).bills[0].shares).toEqual([
      { membershipId: ids.rahim, amountPaisa: 1000_01 },
    ]);
    expect(await deleteBill(db, "salma", id)).toEqual(no("not-found"));
    expect(await deleteBill(db, "rahim", id)).toEqual(ok);
    expect((await money("karim")).bills).toEqual([]);
  });

  it("can be added and deleted by a member", async () => {
    expect(await saveBill(db, "karim", null, { ...wifi, memberIds: [ids.karim, ids.rahim] }, today)).toEqual(ok);
    const [bill] = (await money("karim")).bills;
    expect(bill).toMatchObject({ addedBy: "karim", canEdit: true });
    expect(await deleteBill(db, "karim", bill.id)).toEqual(ok);
  });

  it("remember who paid, who must be from this mess", async () => {
    const paid = (paidBy: string) => saveBill(db, "karim", null, { ...wifi, paidBy, memberIds: [ids.rahim] }, today);
    expect(await paid(ids.salma)).toEqual(no("bad-person"));
    expect(await paid(ids.karim)).toEqual(ok);
    expect((await money("rahim")).bills[0].paidBy).toBe(ids.karim);
  });

  it("can't include people from outside, or nobody", async () => {
    const bad = (memberIds: string[]) => saveBill(db, "rahim", null, { ...wifi, memberIds }, today);
    expect(await bad([ids.rahim, ids.salma])).toEqual(no("bad-person"));
    expect(await bad([])).toEqual(no("bad-person"));
  });
});

describe("fixed bills", () => {
  const wifi = { kind: "wifi" as const, name: null, amountPaisa: 1_000_00 };
  const rubbish = { kind: "other" as const, name: "Rubbish", amountPaisa: 201_00 };
  const set = (who: Who, bills: (typeof wifi | typeof rubbish)[], month = "2026-11") =>
    saveFixedBills(db, who, { month, bills }, today);
  const amounts = async (month: string) => (await money("karim", month)).bills.map((b) => [b.kind, b.amountPaisa, b.fixed]);

  it("count every month from their own on, shared by everyone there, until they change", async () => {
    expect(await set("rahim", [wifi, rubbish])).toEqual(ok);
    expect((await money("rahim", "2026-11")).bills.map((b) => b.shares)).toEqual([
      [{ membershipId: ids.rahim, amountPaisa: 1_000_00 }],
      [{ membershipId: ids.rahim, amountPaisa: 201_00 }],
    ]);
    expect((await money("karim")).bills[1].shares).toEqual([
      { membershipId: ids.rahim, amountPaisa: 101_00 },
      { membershipId: ids.karim, amountPaisa: 100_00 },
    ]);
    expect(await set("rahim", [{ ...rubbish, name: "rubbish", amountPaisa: 250_00 }], "2026-12")).toEqual(ok);
    expect(await amounts("2026-12")).toEqual([["other", 250_00, true]]);
    expect((await money("rahim", "2026-11")).bills).toHaveLength(2);
    expect((await money("salma")).bills).toEqual([]);
  });

  it("give way to a bill entered for the same thing, in that month only", async () => {
    await set("rahim", [wifi, rubbish]);
    const paid = { ...wifi, date: today, amountPaisa: 1_200_00, paidBy: ids.karim, memberIds: [ids.rahim, ids.karim] };
    expect(await saveBill(db, "karim", null, paid, today)).toEqual(ok);
    expect(await amounts("2026-12")).toEqual([["wifi", 1_200_00, false], ["other", 201_00, true]]);
    expect((await money("rahim", "2026-11")).bills.every((b) => b.fixed)).toBe(true);
    await deleteBill(db, "karim", (await money("karim")).bills[0].id);
    expect(await amounts("2026-12")).toEqual([["wifi", 1_000_00, true], ["other", 201_00, true]]);
  });

  it("are set by the manager, for months the mess has lived", async () => {
    expect(await set("karim", [wifi])).toEqual(no("not-allowed"));
    expect(await set("rahim", [wifi], "2027-01")).toEqual(no("bad-date"));
    expect(await set("rahim", [wifi], "2026-10")).toEqual(no("bad-date"));
  });

  it("are only recorded when something changed, and left out while bills are off", async () => {
    await set("rahim", [wifi]);
    await set("rahim", [wifi]);
    expect(await actions()).toEqual(["fixed_bills.changed"]);
    await saveMoneySettings(db, "rahim", { usesBills: false });
    expect(await money("rahim")).toMatchObject({ bills: [], fixedBills: [] });
  });
});

describe("rent", () => {
  const set = (who: Who, month: string, ...rents: [Who, number][]) =>
    saveRents(db, who, { month, rents: rents.map(([p, amountPaisa]) => ({ membershipId: ids[p], amountPaisa })) }, today);
  const rentOf = async (who: Who, month: string) =>
    (await money(who, month)).rents.find((r) => r.membershipId === ids[who])?.amountPaisa;

  it("stays from its month on until it changes", async () => {
    expect(await set("rahim", "2026-11", ["rahim", 4000_00])).toEqual(ok);
    expect(await rentOf("rahim", "2026-12")).toBe(4000_00);
    expect(await set("rahim", "2026-12", ["rahim", 4500_00])).toEqual(ok);
    expect(await rentOf("rahim", "2026-11")).toBe(4000_00);
    expect(await rentOf("rahim", "2026-12")).toBe(4500_00);
    expect(await set("rahim", "2026-12", ["rahim", 0])).toEqual(ok);
    expect((await money("rahim")).rents).toEqual([]);
  });

  it("is set by each member for themselves, and by the manager for anyone here that month", async () => {
    expect(await set("karim", "2026-12", ["karim", 3000_00])).toEqual(ok);
    expect(await set("karim", "2026-12", ["rahim", 1])).toEqual(no("not-allowed"));
    expect(await set("rahim", "2026-12", ["karim", 3200_00], ["rahim", 4000_00])).toEqual(ok);
    expect(await rentOf("karim", "2026-12")).toBe(3200_00);
    expect(await set("rahim", "2026-11", ["karim", 1])).toEqual(no("bad-person"));
    expect(await set("rahim", "2026-12", ["salma", 1])).toEqual(no("bad-person"));
    expect(await set("rahim", "2027-01", ["rahim", 1])).toEqual(no("bad-date"));
    expect((await money("salma")).rents).toEqual([]);
  });

  it("is only recorded when something changed", async () => {
    await set("karim", "2026-12", ["karim", 3000_00]);
    await set("karim", "2026-12", ["karim", 3000_00]);
    expect(await actions()).toEqual(["rent.changed"]);
  });
});

describe("what the mess keeps track of", () => {
  it("is chosen by the manager, for their own mess", async () => {
    expect((await money("karim")).usesDeposits).toBe(false);
    expect(await saveMoneySettings(db, "karim", { usesDeposits: true })).toEqual(no("not-allowed"));
    expect(await saveMoneySettings(db, "rahim", { usesDeposits: true })).toEqual(ok);
    expect(await money("karim")).toMatchObject({ usesDeposits: true, usesBills: true });
    expect(await money("salma")).toMatchObject({ usesDeposits: false, usesBills: false });
  });

  it("leaves rent and bills out while they are off, without losing them", async () => {
    const bill = { date: today, kind: "gas" as const, name: null, amountPaisa: 900_00, paidBy: ids.karim };
    await saveBill(db, "karim", null, { ...bill, memberIds: [ids.karim] }, today);
    await saveRents(db, "karim", { month: "2026-12", rents: [{ membershipId: ids.karim, amountPaisa: 1 }] }, today);
    await saveMoneySettings(db, "rahim", { usesBills: false });
    expect(await money("karim")).toMatchObject({ bills: [], rents: [] });
    await saveMoneySettings(db, "rahim", { usesBills: true });
    expect(await money("karim")).toMatchObject({ bills: [{ amountPaisa: 900_00 }], rents: [{ amountPaisa: 1 }] });
  });
});
