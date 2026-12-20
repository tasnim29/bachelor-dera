// Meal rules, free of any web framework so the mobile app can share them.
import { and, asc, eq, gte, inArray, isNull, lte, or } from "drizzle-orm";
import { auditLog, meals, memberships, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { withClearNames } from "@/features/mess/names";
import { activeMembership } from "@/features/mess/service";
import { addDays, eachDay, lastDayOf } from "@/lib/dates";
import { dhakaDate } from "@/lib/dhaka-date";
import { PLAN_DAYS, USUAL_DAY, dinners, lunches, mealCount, type Change, type Day } from "./day";

export type MealError = "no-mess" | "not-allowed" | "past-day" | "bad-date";
type Result = { ok: true } | { ok: false; error: MealError };

const done: Result = { ok: true };
const fail = (error: MealError): Result => ({ ok: false, error });

const columns = {
  lunch: meals.lunch,
  dinner: meals.dinner,
  guestLunch: meals.guestLunch,
  guestDinner: meals.guestDinner,
};

type Stay = { joinedOn: string; leftOn: string | null };
export const livedHere = (stay: Stay, date: string) =>
  date >= stay.joinedOn && (stay.leftOn === null || date <= stay.leftOn);

/**
 * Changes part of one day. Members change their own meals from today on.
 * The manager can change anyone's, past days included, and those changes are recorded.
 */
export async function changeMeal(
  db: Db,
  actorId: string,
  membershipId: string,
  date: string,
  change: Change,
  today = dhakaDate(),
): Promise<Result> {
  const actor = await activeMembership(db, actorId);
  if (!actor) return fail("no-mess");
  const [person] = await db
    .select({ userId: memberships.userId, joinedOn: memberships.joinedOn, leftOn: memberships.leftOn })
    .from(memberships)
    .where(and(eq(memberships.id, membershipId), eq(memberships.messId, actor.messId)));
  const mine = person?.userId === actorId;
  if (!person || (!mine && actor.role !== "manager")) return fail("not-allowed");
  if (date < today && actor.role !== "manager") return fail("past-day");
  if (!livedHere(person, date) || date > addDays(today, PLAN_DAYS)) return fail("bad-date");

  await db.transaction(async (tx) => {
    const key = and(eq(meals.membershipId, membershipId), eq(meals.date, date));
    await tx.insert(meals).values({ membershipId, date }).onConflictDoNothing();
    const [before] = await tx.select(columns).from(meals).where(key).for("update");
    const [after] = await tx.update(meals).set(change).where(key).returning(columns);
    if (mine && date >= today) return;
    await tx.insert(auditLog).values({
      messId: actor.messId,
      actorId,
      action: "meal.changed",
      before: { membershipId, date, ...before },
      after: { membershipId, date, ...after },
    });
  });
  return done;
}

/** Turns all of your own meals off, or back on, for a range of days. Guests are left alone. */
export async function setMyRange(
  db: Db,
  userId: string,
  from: string,
  to: string,
  eating: boolean,
  today = dhakaDate(),
): Promise<Result> {
  const mine = await activeMembership(db, userId);
  if (!mine) return fail("no-mess");
  if (from < today) return fail("past-day");
  if (to < from || to > addDays(today, PLAN_DAYS) || from < mine.joinedOn) return fail("bad-date");

  const change = { lunch: eating, dinner: eating };
  await db
    .insert(meals)
    .values(eachDay(from, to).map((date) => ({ membershipId: mine.id, date, ...change })))
    .onConflictDoUpdate({ target: [meals.membershipId, meals.date], set: change });
  return done;
}

async function savedDays(db: Db, membershipIds: string[], from: string, to: string) {
  const rows = await db
    .select({ membershipId: meals.membershipId, date: meals.date, ...columns })
    .from(meals)
    .where(
      and(inArray(meals.membershipId, membershipIds), gte(meals.date, from), lte(meals.date, to)),
    );
  const saved = new Map(
    rows.map(({ membershipId, date, ...day }) => [`${membershipId} ${date}`, day as Day]),
  );
  return (membershipId: string, date: string): Day =>
    saved.get(`${membershipId} ${date}`) ?? USUAL_DAY;
}

export type PlannedDay = { date: string; mine: Day; lunches: number; dinners: number };
export type Away = { from: string; to: string };
export type Upcoming = { membershipId: string; days: PlannedDay[]; away: Away[] };

/** Today and the next six days: your meals, and how many the mess cooks for. */
export async function getUpcoming(
  db: Db,
  userId: string,
  today = dhakaDate(),
): Promise<Upcoming | null> {
  const mine = await activeMembership(db, userId);
  if (!mine) return null;
  const last = addDays(today, PLAN_DAYS);
  const people = await db
    .select({ id: memberships.id, joinedOn: memberships.joinedOn, leftOn: memberships.leftOn })
    .from(memberships)
    // Someone whose last day is today still eats today.
    .where(
      and(eq(memberships.messId, mine.messId), or(isNull(memberships.leftOn), gte(memberships.leftOn, today))),
    );
  const dayOf = await savedDays(db, people.map((p) => p.id), today, last);

  const days = eachDay(today, addDays(today, 6)).map((date) => {
    const eating = people.filter((p) => livedHere(p, date)).map((p) => dayOf(p.id, date));
    return {
      date,
      mine: dayOf(mine.id, date),
      lunches: eating.reduce((sum, day) => sum + lunches(day), 0),
      dinners: eating.reduce((sum, day) => sum + dinners(day), 0),
    };
  });

  const away: Away[] = [];
  for (const date of eachDay(today, last)) {
    const day = dayOf(mine.id, date);
    if (day.lunch || day.dinner) continue;
    const current = away.at(-1);
    if (current && addDays(current.to, 1) === date) current.to = date;
    else away.push({ from: date, to: date });
  }
  return { membershipId: mine.id, days, away };
}

export type MonthPerson = {
  id: string;
  name: string;
  image: string | null;
  isYou: boolean;
  total: number;
};
export type MonthMeals = {
  month: string;
  firstMonth: string;
  canEdit: boolean;
  total: number;
  people: MonthPerson[];
  /** Newest first. `days` matches `people`, with null when the person didn't live here. */
  rows: { date: string; total: number; days: (Day | null)[] }[];
};

/** Everyone's meals in a month, up to today. Every member can see it. */
export async function getMonth(
  db: Db,
  userId: string,
  wanted?: string,
  today = dhakaDate(),
): Promise<MonthMeals | null> {
  const mine = await activeMembership(db, userId);
  if (!mine) return null;
  const roster = await db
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
    .where(eq(memberships.messId, mine.messId))
    .orderBy(asc(memberships.joinedOn), asc(user.name));
  const everyone = withClearNames(roster);

  const firstMonth = everyone[0].joinedOn.slice(0, 7);
  const thisMonth = today.slice(0, 7);
  const month = wanted && wanted >= firstMonth && wanted <= thisMonth ? wanted : thisMonth;
  const first = `${month}-01`;
  const last = month === thisMonth ? today : lastDayOf(month);

  const people = everyone.filter((p) => p.joinedOn <= last && (!p.leftOn || p.leftOn >= first));
  const dayOf = await savedDays(db, people.map((p) => p.id), first, last);
  const rows = eachDay(first, last)
    .map((date) => {
      const days = people.map((p) => (livedHere(p, date) ? dayOf(p.id, date) : null));
      return { date, days, total: days.reduce((sum, day) => sum + (day ? mealCount(day) : 0), 0) };
    })
    .filter((row) => row.days.some(Boolean))
    .reverse();

  return {
    month,
    firstMonth,
    canEdit: mine.role === "manager",
    total: rows.reduce((sum, row) => sum + row.total, 0),
    people: people.map((p, i) => ({
      id: p.id,
      name: p.name,
      image: p.image,
      isYou: p.userId === userId,
      total: rows.reduce((sum, { days }) => sum + (days[i] ? mealCount(days[i]) : 0), 0),
    })),
    rows,
  };
}
