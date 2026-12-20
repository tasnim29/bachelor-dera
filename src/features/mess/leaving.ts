// Leaving a mess, and coming back. Free of any web framework so the mobile app can share it.
import { and, asc, desc, eq, gt, gte, isNull, or } from "drizzle-orm";
import { auditLog, bazarDuties, bazarTrips, bills, billShares, deposits, joinRequests, meals, memberships } from "@/db/schema";
import type { Db } from "@/db/types";
import { addDays, addMonths, eachDay } from "@/lib/dates";
import { dhakaDate } from "@/lib/dhaka-date";
import { activeMembership, type MessError } from "./service";

type Result = { ok: true } | { ok: false; error: MessError };
const done: Result = { ok: true };
const fail = (error: MessError): Result => ({ ok: false, error });

/** The manager can pick a last day back to the start of last month, for someone who moved out before anyone noted it. */
export const earliestLastDay = (today: string) => `${addMonths(today.slice(0, 7), -1)}-01`;

/** Locks everyone living in the mess, so leaving and handing over the manager role wait for each other. */
const lockPeople = (tx: Db, messId: string) =>
  tx
    .select()
    .from(memberships)
    .where(and(eq(memberships.messId, messId), isNull(memberships.leftOn)))
    .orderBy(asc(memberships.id))
    .for("update");

/** Money from after someone's last day would drop out of the hisab, so it has to be sorted out first. */
async function hasMoneyAfter(tx: Db, membershipId: string, lastDay: string) {
  // A trip needs the shopper to live here that day. The rest belongs to a month.
  const nextMonth = `${addMonths(lastDay.slice(0, 7), 1)}-01`;
  const found = await Promise.all([
    tx
      .select({ id: bazarTrips.id })
      .from(bazarTrips)
      .where(and(eq(bazarTrips.shopperId, membershipId), gt(bazarTrips.date, lastDay)))
      .limit(1),
    tx
      .select({ id: deposits.id })
      .from(deposits)
      .where(and(eq(deposits.membershipId, membershipId), gte(deposits.date, nextMonth)))
      .limit(1),
    tx
      .select({ id: bills.id })
      .from(bills)
      .leftJoin(billShares, eq(billShares.billId, bills.id))
      .where(
        and(gte(bills.date, nextMonth), or(eq(bills.paidBy, membershipId), eq(billShares.membershipId, membershipId))),
      )
      .limit(1),
  ]);
  return found.some((rows) => rows.length > 0);
}

async function endStay(
  tx: Db,
  actorId: string,
  person: typeof memberships.$inferSelect,
  lastDay: string,
): Promise<Result> {
  if (await hasMoneyAfter(tx, person.id, lastDay)) return fail("money-after");
  await tx.update(memberships).set({ leftOn: lastDay }).where(eq(memberships.id, person.id));
  // What was planned for later no longer counts.
  await tx.delete(meals).where(and(eq(meals.membershipId, person.id), gt(meals.date, lastDay)));
  await tx.delete(bazarDuties).where(and(eq(bazarDuties.membershipId, person.id), gt(bazarDuties.date, lastDay)));
  await tx.insert(auditLog).values({
    messId: person.messId,
    actorId,
    action: actorId === person.userId ? "member.left" : "member.removed",
    before: { membershipId: person.id },
    after: { membershipId: person.id, leftOn: lastDay },
  });
  return done;
}

/** Only the manager can remove someone. Everything up to their last day stays in the hisab. */
export async function removeMember(
  db: Db,
  managerId: string,
  membershipId: string,
  lastDay: string,
  today = dhakaDate(),
): Promise<Result> {
  const mine = await activeMembership(db, managerId);
  if (mine?.role !== "manager") return fail("not-manager");
  return db.transaction(async (tx) => {
    const people = await lockPeople(tx, mine.messId);
    if (!people.some((p) => p.userId === managerId && p.role === "manager")) return fail("not-manager");
    const person = people.find((p) => p.id === membershipId && p.userId !== managerId);
    if (!person) return fail("member-gone");
    if (lastDay > today || lastDay < person.joinedOn || lastDay < earliestLastDay(today)) return fail("bad-last-day");
    return endStay(tx, managerId, person, lastDay);
  });
}

/** Leaving by yourself, with today as the last day. A manager hands over first, unless nobody else is left. */
export async function leaveMess(db: Db, userId: string, today = dhakaDate()): Promise<Result> {
  const mine = await activeMembership(db, userId);
  if (!mine) return fail("member-gone");
  return db.transaction(async (tx) => {
    const people = await lockPeople(tx, mine.messId);
    const me = people.find((p) => p.userId === userId);
    if (!me) return fail("member-gone");
    if (me.role === "manager" && people.length > 1) return fail("hand-over-first");
    // Without a manager nobody could ever answer these.
    if (people.length === 1) await tx.delete(joinRequests).where(eq(joinRequests.messId, mine.messId));
    return endStay(tx, userId, me, today);
  });
}

/**
 * Lets someone in. Back in the month they left, they carry on as the same member, so they don't
 * share that month's bills twice. The days they were away count no meals.
 */
export async function startStay(tx: Db, messId: string, userId: string, today: string): Promise<void> {
  const [last] = await tx
    .select({ id: memberships.id, leftOn: memberships.leftOn })
    .from(memberships)
    .where(and(eq(memberships.messId, messId), eq(memberships.userId, userId)))
    .orderBy(desc(memberships.joinedOn))
    .limit(1);
  if (!last?.leftOn || last.leftOn.slice(0, 7) !== today.slice(0, 7)) {
    await tx.insert(memberships).values({ messId, userId, joinedOn: today });
    return;
  }
  await tx.update(memberships).set({ leftOn: null, role: "member" }).where(eq(memberships.id, last.id));
  const away = eachDay(addDays(last.leftOn, 1), addDays(today, -1));
  if (away.length) {
    await tx.insert(meals).values(away.map((date) => ({ membershipId: last.id, date, lunch: false, dinner: false })));
  }
}
