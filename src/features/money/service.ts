// Bazar, rent, bills and deposits, free of any web framework so the mobile app can share them.
import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { auditLog, bazarItems, bazarTrips, billShares, bills, deposits, fixedBills, memberships, messes, rents, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { livedHere } from "@/features/meals/service";
import { withClearNames } from "@/features/mess/names";
import { activeMembership } from "@/features/mess/service";
import { lastDayOf } from "@/lib/dates";
import { dhakaDate } from "@/lib/dhaka-date";
import { splitBill } from "./hisab";
import type { BillKind, Category } from "./kinds";

export type MoneyError = "no-mess" | "not-allowed" | "not-found" | "bad-date" | "bad-person";
type Result = { ok: true } | { ok: false; error: MoneyError };

const done: Result = { ok: true };
const fail = (error: MoneyError): Result => ({ ok: false, error });

export type PaidFrom = "mess" | "shopper";
export type Line = {
  category: Category;
  name: string | null;
  amountPaisa: number;
  quantityMilli: number | null;
};
export type TripInput = { date: string; shopperId: string; paidFrom: PaidFrom; items: Line[] };
export type DepositInput = { date: string; membershipId: string; amountPaisa: number };
export type BillInput = {
  date: string;
  kind: BillKind;
  name: string | null;
  amountPaisa: number;
  /** Who paid it for everyone, or null when no member has. */
  paidBy: string | null;
  memberIds: string[];
};
export type Rent = { membershipId: string; amountPaisa: number };
/** `name` is only for the kind "other". */
export type FixedBill = { kind: BillKind; name: string | null; amountPaisa: number };

/** Whether two bills are for the same thing, so that one takes the other's place. */
export const sameBill = (a: Omit<FixedBill, "amountPaisa">, b: Omit<FixedBill, "amountPaisa">) =>
  a.kind === b.kind && (a.kind !== "other" || a.name?.toLowerCase() === b.name?.toLowerCase());

type Actor = NonNullable<Awaited<ReturnType<typeof activeMembership>>> & { userId: string };

export async function findActor(db: Db, userId: string): Promise<Actor | null> {
  const mine = await activeMembership(db, userId);
  return mine && { ...mine, userId };
}

export const record = (db: Db, actor: Actor, change: { action: string; before?: object; after?: object }) =>
  db.insert(auditLog).values({ messId: actor.messId, actorId: actor.userId, ...change });

/** Everyone who has ever lived in the mess, first to join first. */
export const roster = async (db: Db, messId: string) =>
  withClearNames(
    await db
      .select({
        id: memberships.id,
        userId: memberships.userId,
        joinedOn: memberships.joinedOn,
        leftOn: memberships.leftOn,
        name: user.name,
        username: user.username,
        image: user.image,
      })
      .from(memberships)
      .innerJoin(user, eq(user.id, memberships.userId))
      .where(eq(memberships.messId, messId))
      .orderBy(asc(memberships.joinedOn), asc(user.name)),
  );

/** Rent, bills and deposits belong to a month, so living here for part of it is enough. */
function livedInMonthOf(stay: { joinedOn: string; leftOn: string | null }, date: string) {
  const month = date.slice(0, 7);
  return stay.joinedOn.slice(0, 7) <= month && (!stay.leftOn || stay.leftOn.slice(0, 7) >= month);
}

const itemColumns = {
  category: bazarItems.category,
  name: bazarItems.name,
  amountPaisa: bazarItems.amountPaisa,
  quantityMilli: bazarItems.quantityMilli,
};

/** Members look after trips they made and entered themselves. The manager looks after all of them. */
const canEditTrip = (actor: Actor, trip: { createdBy: string; shopperId: string }) =>
  actor.role === "manager" || (trip.createdBy === actor.userId && trip.shopperId === actor.id);

async function lockTrip(tx: Db, actor: Actor, id: string) {
  const [trip] = await tx
    .select()
    .from(bazarTrips)
    .where(and(eq(bazarTrips.id, id), eq(bazarTrips.messId, actor.messId)))
    .for("update");
  if (!trip) return null;
  const items = await tx
    .select(itemColumns)
    .from(bazarItems)
    .where(eq(bazarItems.tripId, id))
    .orderBy(asc(bazarItems.position));
  const { date, shopperId, paidFrom } = trip;
  return { trip, before: { id, date, shopperId, paidFrom, items } };
}

/** Adds a trip, or replaces the one with this id. */
export async function saveTrip(
  db: Db,
  userId: string,
  id: string | null,
  { items, ...trip }: TripInput,
  today = dhakaDate(),
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  if (actor.role !== "manager" && trip.shopperId !== actor.id) return fail("not-allowed");
  const shopper = (await roster(db, actor.messId)).find((p) => p.id === trip.shopperId);
  if (!shopper) return fail("bad-person");
  if (trip.date > today || !livedHere(shopper, trip.date)) return fail("bad-date");

  return db.transaction(async (tx) => {
    const old = id ? await lockTrip(tx, actor, id) : null;
    if (id && !old) return fail("not-found");
    if (old && !canEditTrip(actor, old.trip)) return fail("not-allowed");

    let tripId = id;
    if (tripId) {
      await tx.update(bazarTrips).set(trip).where(eq(bazarTrips.id, tripId));
      await tx.delete(bazarItems).where(eq(bazarItems.tripId, tripId));
    } else {
      const [added] = await tx
        .insert(bazarTrips)
        .values({ ...trip, messId: actor.messId, createdBy: userId })
        .returning({ id: bazarTrips.id });
      tripId = added.id;
    }
    const savedId = tripId;
    await tx
      .insert(bazarItems)
      .values(items.map((item, position) => ({ ...item, tripId: savedId, position })));
    await record(tx, actor, {
      action: old ? "bazar.changed" : "bazar.added",
      before: old?.before,
      after: { id: savedId, ...trip, items },
    });
    return done;
  });
}

export async function deleteTrip(db: Db, userId: string, id: string): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  return db.transaction(async (tx) => {
    const old = await lockTrip(tx, actor, id);
    if (!old) return fail("not-found");
    if (!canEditTrip(actor, old.trip)) return fail("not-allowed");
    await tx.delete(bazarTrips).where(eq(bazarTrips.id, id));
    await record(tx, actor, { action: "bazar.deleted", before: old.before });
    return done;
  });
}

const depositColumns = {
  id: deposits.id,
  date: deposits.date,
  membershipId: deposits.membershipId,
  amountPaisa: deposits.amountPaisa,
};

/** Anyone can add a deposit or a bill. Changing one is for whoever added it, and the manager. */
const canEditEntry = (actor: Actor, entry: { createdBy: string }) =>
  actor.role === "manager" || entry.createdBy === actor.userId;

export async function saveDeposit(
  db: Db,
  userId: string,
  id: string | null,
  deposit: DepositInput,
  today = dhakaDate(),
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  const person = (await roster(db, actor.messId)).find((p) => p.id === deposit.membershipId);
  if (!person) return fail("bad-person");
  if (deposit.date > today || !livedInMonthOf(person, deposit.date)) return fail("bad-date");

  return db.transaction(async (tx) => {
    if (!id) {
      const [after] = await tx
        .insert(deposits)
        .values({ ...deposit, messId: actor.messId, createdBy: userId })
        .returning(depositColumns);
      await record(tx, actor, { action: "deposit.added", after });
      return done;
    }
    const key = and(eq(deposits.id, id), eq(deposits.messId, actor.messId));
    const [old] = await tx
      .select({ createdBy: deposits.createdBy, before: depositColumns })
      .from(deposits)
      .where(key)
      .for("update");
    if (!old) return fail("not-found");
    if (!canEditEntry(actor, old)) return fail("not-allowed");
    const [after] = await tx.update(deposits).set(deposit).where(key).returning(depositColumns);
    await record(tx, actor, { action: "deposit.changed", before: old.before, after });
    return done;
  });
}

export async function deleteDeposit(db: Db, userId: string, id: string): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  return db.transaction(async (tx) => {
    const key = and(eq(deposits.id, id), eq(deposits.messId, actor.messId));
    const [old] = await tx
      .select({ createdBy: deposits.createdBy, before: depositColumns })
      .from(deposits)
      .where(key)
      .for("update");
    if (!old) return fail("not-found");
    if (!canEditEntry(actor, old)) return fail("not-allowed");
    await tx.delete(deposits).where(key);
    await record(tx, actor, { action: "deposit.deleted", before: old.before });
    return done;
  });
}

const billColumns = {
  id: bills.id,
  date: bills.date,
  kind: bills.kind,
  name: bills.name,
  amountPaisa: bills.amountPaisa,
  paidBy: bills.paidBy,
};
const shareColumns = { membershipId: billShares.membershipId, amountPaisa: billShares.amountPaisa };

async function lockBill(tx: Db, actor: Actor, id: string) {
  const [row] = await tx
    .select({ createdBy: bills.createdBy, bill: billColumns })
    .from(bills)
    .where(and(eq(bills.id, id), eq(bills.messId, actor.messId)))
    .for("update");
  if (!row) return null;
  const shares = await tx.select(shareColumns).from(billShares).where(eq(billShares.billId, id));
  return { createdBy: row.createdBy, before: { ...row.bill, shares } };
}

/** Adds or replaces a bill, split equally between the chosen people. */
export async function saveBill(
  db: Db,
  userId: string,
  id: string | null,
  { memberIds, ...bill }: BillInput,
  today = dhakaDate(),
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  const everyone = await roster(db, actor.messId);
  if (bill.date > today || bill.date.slice(0, 7) < everyone[0].joinedOn.slice(0, 7)) return fail("bad-date");
  const payers = everyone.filter((p) => memberIds.includes(p.id) && livedInMonthOf(p, bill.date));
  if (!payers.length || payers.length !== new Set(memberIds).size) return fail("bad-person");
  if (bill.paidBy && !everyone.some((p) => p.id === bill.paidBy && livedInMonthOf(p, bill.date))) {
    return fail("bad-person");
  }
  const amounts = splitBill(bill.amountPaisa, payers.length);
  const shares = payers.map((p, i) => ({ membershipId: p.id, amountPaisa: amounts[i] }));

  return db.transaction(async (tx) => {
    const old = id ? await lockBill(tx, actor, id) : null;
    if (id && !old) return fail("not-found");
    if (old && !canEditEntry(actor, old)) return fail("not-allowed");
    let billId = id;
    if (billId) {
      await tx.update(bills).set(bill).where(eq(bills.id, billId));
      await tx.delete(billShares).where(eq(billShares.billId, billId));
    } else {
      const [added] = await tx
        .insert(bills)
        .values({ ...bill, messId: actor.messId, createdBy: userId })
        .returning({ id: bills.id });
      billId = added.id;
    }
    const savedId = billId;
    await tx.insert(billShares).values(shares.map((share) => ({ ...share, billId: savedId })));
    await record(tx, actor, {
      action: old ? "bill.changed" : "bill.added",
      before: old?.before,
      after: { id: savedId, ...bill, shares },
    });
    return done;
  });
}

export async function deleteBill(db: Db, userId: string, id: string): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  return db.transaction(async (tx) => {
    const old = await lockBill(tx, actor, id);
    if (!old) return fail("not-found");
    if (!canEditEntry(actor, old)) return fail("not-allowed");
    await tx.delete(bills).where(eq(bills.id, id));
    await record(tx, actor, { action: "bill.deleted", before: old.before });
    return done;
  });
}

/** The rent each person pays in a month: the newest amount set for that month or an earlier one. */
async function rentsIn(db: Db, messId: string, month: string): Promise<Rent[]> {
  const rows = await db
    .select({ membershipId: rents.membershipId, amountPaisa: rents.amountPaisa })
    .from(rents)
    .innerJoin(memberships, eq(memberships.id, rents.membershipId))
    .where(and(eq(memberships.messId, messId), lte(rents.fromMonth, `${month}-01`)))
    .orderBy(desc(rents.fromMonth));
  return rows.filter((row, i) => rows.findIndex((r) => r.membershipId === row.membershipId) === i);
}

/** Sets rent from a month on. Members set their own, and the manager can set anyone's. */
export async function saveRents(
  db: Db,
  userId: string,
  { month, rents: wanted }: { month: string; rents: Rent[] },
  today = dhakaDate(),
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  if (actor.role !== "manager" && wanted.some((r) => r.membershipId !== actor.id)) return fail("not-allowed");
  if (month > today.slice(0, 7)) return fail("bad-date");
  const fromMonth = `${month}-01`;
  const here = (await roster(db, actor.messId)).filter((p) => livedInMonthOf(p, fromMonth));
  if (!wanted.every((r) => here.some((p) => p.id === r.membershipId))) return fail("bad-person");

  return db.transaction(async (tx) => {
    const now = await rentsIn(tx, actor.messId, month);
    const paying = (id: string) => now.find((r) => r.membershipId === id)?.amountPaisa ?? 0;
    const changed = wanted.filter((r) => r.amountPaisa !== paying(r.membershipId));
    if (!changed.length) return done;
    for (const { membershipId, amountPaisa } of changed) {
      await tx
        .insert(rents)
        .values({ membershipId, fromMonth, amountPaisa })
        .onConflictDoUpdate({ target: [rents.membershipId, rents.fromMonth], set: { amountPaisa } });
    }
    const before = changed.map(({ membershipId }) => ({ membershipId, amountPaisa: paying(membershipId) }));
    await record(tx, actor, { action: "rent.changed", before: { month, rents: before }, after: { month, rents: changed } });
    return done;
  });
}

/** The bills that repeat in a month: the newest amount set for that month or an earlier one. */
async function fixedBillsIn(db: Db, messId: string, month: string): Promise<FixedBill[]> {
  const rows = await db
    .select({ kind: fixedBills.kind, name: fixedBills.name, amountPaisa: fixedBills.amountPaisa })
    .from(fixedBills)
    .where(and(eq(fixedBills.messId, messId), lte(fixedBills.fromMonth, `${month}-01`)))
    .orderBy(desc(fixedBills.fromMonth), asc(fixedBills.kind), asc(fixedBills.name));
  return rows
    .filter((row, i) => rows.findIndex((r) => sameBill(r, row)) === i && row.amountPaisa > 0)
    .map((row) => ({ ...row, name: row.name || null }));
}

/** Replaces the list of bills that repeat, from a month on. Only the manager can. */
export async function saveFixedBills(
  db: Db,
  userId: string,
  { month, bills: wanted }: { month: string; bills: FixedBill[] },
  today = dhakaDate(),
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  if (actor.role !== "manager") return fail("not-allowed");
  const [first] = await roster(db, actor.messId);
  if (month > today.slice(0, 7) || month < first.joinedOn.slice(0, 7)) return fail("bad-date");

  return db.transaction(async (tx) => {
    const before = await fixedBillsIn(tx, actor.messId, month);
    const stopped = before.filter((old) => !wanted.some((bill) => sameBill(bill, old)));
    const changed = [
      ...wanted
        .map((bill) => ({ ...bill, old: before.find((b) => sameBill(b, bill)) }))
        .filter(({ amountPaisa, old }) => amountPaisa !== old?.amountPaisa)
        // Keeps the first spelling of a name, so there is one row for it.
        .map(({ kind, name, amountPaisa, old }) => ({ kind, name: old ? old.name : name, amountPaisa })),
      ...stopped.map((old) => ({ ...old, amountPaisa: 0 })),
    ];
    if (!changed.length) return done;
    for (const { kind, name, amountPaisa } of changed) {
      await tx
        .insert(fixedBills)
        .values({ messId: actor.messId, kind, name: name ?? "", fromMonth: `${month}-01`, amountPaisa })
        .onConflictDoUpdate({
          target: [fixedBills.messId, fixedBills.kind, fixedBills.name, fixedBills.fromMonth],
          set: { amountPaisa },
        });
    }
    await record(tx, actor, { action: "fixed_bills.changed", before: { month, bills: before }, after: { month, bills: wanted } });
    return done;
  });
}

export type MoneySettings = { usesDeposits: boolean; usesBills: boolean };

/**
 * Chooses what this mess keeps track of. Nothing is deleted by turning something off:
 * deposits already written down still count, while rent and bills are left out until turned on again.
 */
export async function saveMoneySettings(
  db: Db,
  userId: string,
  settings: Partial<MoneySettings>,
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  if (actor.role !== "manager") return fail("not-allowed");
  return db.transaction(async (tx) => {
    await tx.update(messes).set(settings).where(eq(messes.id, actor.messId));
    await record(tx, actor, { action: "mess.money_settings", after: settings });
    return done;
  });
}

export type Person = { id: string; name: string; image: string | null; isYou: boolean };
export type Trip = TripInput & { id: string; totalPaisa: number; canEdit: boolean };
/** `addedBy` is a name. */
type Added = { canEdit: boolean; addedBy: string | null };
export type Deposit = DepositInput & Added & { id: string };
export type Bill = Omit<BillInput, "memberIds"> & Added & {
  id: string;
  /** Comes from the fixed bills, and has no entry of its own in this month. */
  fixed: boolean;
  shares: { membershipId: string; amountPaisa: number }[];
};
export type MoneyMonth = MoneySettings & {
  month: string;
  firstMonth: string;
  today: string;
  isManager: boolean;
  myId: string;
  /** Everyone who lived here in this month. */
  people: Person[];
  bazarPaisa: number;
  /** Biggest first, leaving out categories with nothing spent. */
  byCategory: { category: Category; amountPaisa: number }[];
  /** Newest first, as are deposits and bills. */
  trips: Trip[];
  deposits: Deposit[];
  /** Empty while the mess leaves bills and rent out, as are `fixedBills` and `rents`. */
  bills: Bill[];
  fixedBills: FixedBill[];
  /** Only people who have a rent set. */
  rents: Rent[];
};

const sum = (rows: { amountPaisa: number }[]) => rows.reduce((total, row) => total + row.amountPaisa, 0);

/** All the money of one month. Every member can see it. */
export async function getMoney(
  db: Db,
  userId: string,
  wanted?: string,
  today = dhakaDate(),
): Promise<MoneyMonth | null> {
  const actor = await findActor(db, userId);
  if (!actor) return null;
  const everyone = await roster(db, actor.messId);
  const firstMonth = everyone[0].joinedOn.slice(0, 7);
  const thisMonth = today.slice(0, 7);
  const month = wanted && wanted >= firstMonth && wanted <= thisMonth ? wanted : thisMonth;
  const from = `${month}-01`;
  const to = lastDayOf(month);

  const [tripRows, depositRows, billRows, rentRows, fixedRows, [mess]] = await Promise.all([
    db
      .select()
      .from(bazarTrips)
      .where(and(eq(bazarTrips.messId, actor.messId), gte(bazarTrips.date, from), lte(bazarTrips.date, to)))
      .orderBy(desc(bazarTrips.date), desc(bazarTrips.createdAt)),
    db
      .select({ createdBy: deposits.createdBy, deposit: depositColumns })
      .from(deposits)
      .where(and(eq(deposits.messId, actor.messId), gte(deposits.date, from), lte(deposits.date, to)))
      .orderBy(desc(deposits.date), desc(deposits.createdAt)),
    db
      .select({ createdBy: bills.createdBy, bill: billColumns })
      .from(bills)
      .where(and(eq(bills.messId, actor.messId), gte(bills.date, from), lte(bills.date, to)))
      .orderBy(desc(bills.date), desc(bills.createdAt)),
    rentsIn(db, actor.messId, month),
    fixedBillsIn(db, actor.messId, month),
    db
      .select({ usesDeposits: messes.usesDeposits, usesBills: messes.usesBills })
      .from(messes)
      .where(eq(messes.id, actor.messId)),
  ]);
  const [itemRows, shareRows] = await Promise.all([
    db
      .select({ tripId: bazarItems.tripId, item: itemColumns })
      .from(bazarItems)
      .where(inArray(bazarItems.tripId, tripRows.map((t) => t.id)))
      .orderBy(asc(bazarItems.position)),
    db
      .select({ billId: billShares.billId, share: shareColumns })
      .from(billShares)
      .where(inArray(billShares.billId, billRows.map((row) => row.bill.id))),
  ]);

  const trips = tripRows.map((trip): Trip => {
    const { id, date, shopperId, paidFrom } = trip;
    const items = itemRows.filter((row) => row.tripId === id).map((row) => row.item);
    return { id, date, shopperId, paidFrom, items, totalPaisa: sum(items), canEdit: canEditTrip(actor, trip) };
  });
  const spent = new Map<Category, number>();
  for (const { item } of itemRows) {
    spent.set(item.category, (spent.get(item.category) ?? 0) + item.amountPaisa);
  }
  const added = (entry: { createdBy: string }): Added => ({
    canEdit: canEditEntry(actor, entry),
    addedBy: everyone.find((p) => p.userId === entry.createdBy)?.name ?? null,
  });

  const people = everyone.filter((p) => livedInMonthOf(p, from));
  const fixed = mess.usesBills ? fixedRows : [];
  const entered = (mess.usesBills ? billRows : []).map(
    (row): Bill => ({
      ...row.bill,
      ...added(row),
      fixed: false,
      shares: shareRows.filter(({ billId }) => billId === row.bill.id).map(({ share }) => share),
    }),
  );
  // Everyone here this month shares a fixed bill. Anyone can enter the real one, for example after paying it.
  const repeated = fixed
    .filter((bill) => !entered.some((e) => sameBill(e, bill)))
    .map((bill): Bill => {
      const amounts = splitBill(bill.amountPaisa, people.length);
      return {
        ...bill,
        id: `fixed-${bill.kind}-${bill.name ?? ""}`,
        date: from,
        paidBy: null,
        canEdit: true,
        addedBy: null,
        fixed: true,
        shares: people.map((p, i) => ({ membershipId: p.id, amountPaisa: amounts[i] })),
      };
    });

  return {
    month,
    firstMonth,
    today,
    isManager: actor.role === "manager",
    myId: actor.id,
    people: people.map((p) => ({ id: p.id, name: p.name, image: p.image, isYou: p.userId === userId })),
    bazarPaisa: sum(itemRows.map((row) => row.item)),
    byCategory: [...spent]
      .map(([category, amountPaisa]) => ({ category, amountPaisa }))
      .sort((a, b) => b.amountPaisa - a.amountPaisa),
    trips,
    deposits: depositRows.map((row) => ({ ...row.deposit, ...added(row) })),
    bills: [...entered, ...repeated],
    fixedBills: fixed,
    rents: (mess.usesBills ? rentRows : []).filter((r) => r.amountPaisa > 0 && people.some((p) => p.id === r.membershipId)),
    ...mess,
  };
}
