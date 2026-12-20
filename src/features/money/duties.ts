// Whose turn it is to do the bazar. Free of any web framework so the mobile app can share it.
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { bazarDuties } from "@/db/schema";
import type { Db } from "@/db/types";
import { addDays, addMonths, eachDay, lastDayOf } from "@/lib/dates";
import { dhakaDate } from "@/lib/dhaka-date";
import { splitEvenly } from "./kinds";
import { findActor, record, roster, type MoneyError, type Person } from "./service";

type Result = { ok: true } | { ok: false; error: MoneyError };
const done: Result = { ok: true };
const fail = (error: MoneyError): Result => ({ ok: false, error });

export type Duty = { date: string; membershipId: string };
export type ScheduleInput = { month: string; memberIds: string[]; inARow: number };

/**
 * Shares days out so that nobody has more than one day above anyone else.
 * People take turns in the order given, a few days in a row, and the first ones get any extra day.
 */
export function shareDays(days: string[], people: string[], inARow: number): Duty[] {
  const left = splitEvenly(days.length, people.length);
  const duties: Duty[] = [];
  while (duties.length < days.length) {
    people.forEach((membershipId, i) => {
      const turn = Math.min(inARow, left[i]);
      left[i] -= turn;
      for (let n = 0; n < turn; n++) duties.push({ date: days[duties.length], membershipId });
    });
  }
  return duties;
}

export type Turn = { membershipId: string; days: string[] };

/** Groups each person's days in a row into turns. Starts with the turn `today` is in, or the next one. */
export function turnsFrom(duties: Duty[], today: string): Turn[] {
  const turns: Turn[] = [];
  for (const { date, membershipId } of duties) {
    const last = turns.at(-1);
    if (last?.membershipId === membershipId && addDays(last.days.at(-1)!, 1) === date) last.days.push(date);
    else turns.push({ membershipId, days: [date] });
  }
  return turns.filter((turn) => turn.days.at(-1)! >= today);
}

const between = (messId: string, from: string, to: string) =>
  and(eq(bazarDuties.messId, messId), gte(bazarDuties.date, from), lte(bazarDuties.date, to));
const columns = { date: bazarDuties.date, membershipId: bazarDuties.membershipId };

/** Shares out this month from today on, or all of next month, replacing what was there. */
export async function makeSchedule(
  db: Db,
  userId: string,
  { month, memberIds, inARow }: ScheduleInput,
  today = dhakaDate(),
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  if (actor.role !== "manager") return fail("not-allowed");
  const thisMonth = today.slice(0, 7);
  if (month !== thisMonth && month !== addMonths(thisMonth, 1)) return fail("bad-date");
  const people = (await roster(db, actor.messId)).filter((p) => !p.leftOn && memberIds.includes(p.id));
  if (!people.length || people.length !== new Set(memberIds).size) return fail("bad-person");

  const from = month === thisMonth ? today : `${month}-01`;
  const to = lastDayOf(month);
  return db.transaction(async (tx) => {
    // Whoever has had the fewest days since the start of last month goes first, so extra days even out.
    const earlier = await tx
      .select(columns)
      .from(bazarDuties)
      .where(and(between(actor.messId, `${addMonths(month, -1)}-01`, to)));
    const had = (id: string) => earlier.filter((d) => d.membershipId === id && d.date < from).length;
    const order = people.map((p) => p.id).sort((a, b) => had(a) - had(b));
    const duties = shareDays(eachDay(from, to), order, inARow);

    await tx.delete(bazarDuties).where(between(actor.messId, from, to));
    for (const { date, membershipId } of duties) {
      await tx
        .insert(bazarDuties)
        .values({ messId: actor.messId, date, membershipId })
        .onConflictDoUpdate({ target: [bazarDuties.messId, bazarDuties.date], set: { membershipId } });
    }
    const before = earlier.filter((d) => d.date >= from);
    await record(tx, actor, {
      action: "schedule.made",
      before: before.length ? { duties: before } : undefined,
      after: { month, inARow, duties },
    });
    return done;
  });
}

/** Gives one day to someone else, for swaps. */
export async function changeDuty(
  db: Db,
  userId: string,
  { date, membershipId }: Duty,
  today = dhakaDate(),
): Promise<Result> {
  const actor = await findActor(db, userId);
  if (!actor) return fail("no-mess");
  if (actor.role !== "manager") return fail("not-allowed");
  if (date < today) return fail("bad-date");
  const person = (await roster(db, actor.messId)).find((p) => p.id === membershipId && !p.leftOn);
  if (!person) return fail("bad-person");
  return db.transaction(async (tx) => {
    const key = and(eq(bazarDuties.messId, actor.messId), eq(bazarDuties.date, date));
    const [before] = await tx.select(columns).from(bazarDuties).where(key).for("update");
    if (!before) return fail("not-found");
    if (before.membershipId === membershipId) return done;
    await tx.update(bazarDuties).set({ membershipId }).where(key);
    await record(tx, actor, { action: "schedule.changed", before, after: { date, membershipId } });
    return done;
  });
}

export type Schedule = {
  today: string;
  isManager: boolean;
  people: Person[];
  /** This month, then next month. `duties` is empty until the manager makes a schedule. */
  months: { month: string; duties: Duty[] }[];
};

export async function getSchedule(db: Db, userId: string, today = dhakaDate()): Promise<Schedule | null> {
  const actor = await findActor(db, userId);
  if (!actor) return null;
  const months = [today.slice(0, 7), addMonths(today.slice(0, 7), 1)];
  const [everyone, duties] = await Promise.all([
    roster(db, actor.messId),
    db
      .select(columns)
      .from(bazarDuties)
      .where(between(actor.messId, `${months[0]}-01`, lastDayOf(months[1])))
      .orderBy(asc(bazarDuties.date)),
  ]);
  return {
    today,
    isManager: actor.role === "manager",
    people: everyone
      .filter((p) => !p.leftOn)
      .map((p) => ({ id: p.id, name: p.name, image: p.image, isYou: p.userId === userId })),
    months: months.map((month) => ({ month, duties: duties.filter((d) => d.date.startsWith(month)) })),
  };
}
