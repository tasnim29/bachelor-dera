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
    .values([{ name: "Green" }, { name: "Blue" }])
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

  it("counts own-pocket bazar as the shopper's deposit, and follows later changes", async () => {
    await saveTrip(db, "karim", null, trip("karim", today, [rice], "shopper"), today);
    const [deposit] = (await money("karim")).deposits;
    expect(deposit).toMatchObject({ membershipId: ids.karim, amountPaisa: 650_00, fromBazar: true });
    await saveTrip(db, "karim", deposit.id, trip("karim", today, [fish], "shopper"), today);
    expect((await money("karim")).deposits).toMatchObject([{ amountPaisa: 800_00 }]);
    await saveTrip(db, "karim", deposit.id, trip("karim", today, [fish]), today);
    expect((await money("karim")).deposits).toEqual([]);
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
    expect(november.people.map((p) => p.username)).toEqual(["rahim"]);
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
    expect(added).toMatchObject({ ...karims, fromBazar: false, addedBy: "rahim", canEdit: false });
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
  const wifi = { date: today, kind: "wifi" as const, name: null, amountPaisa: 1000_01 };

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

  it("can't include people from outside, or nobody", async () => {
    const bad = (memberIds: string[]) => saveBill(db, "rahim", null, { ...wifi, memberIds }, today);
    expect(await bad([ids.rahim, ids.salma])).toEqual(no("bad-person"));
    expect(await bad([])).toEqual(no("bad-person"));
  });
});
