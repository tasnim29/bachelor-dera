// Mess Wrapped: the fun side of a month, like a year in review but for one mess. Pure, and shared with the mobile app.
import { mealCount, type Day } from "@/features/meals/day";
import type { MonthMeals } from "@/features/meals/service";
import { mealRate, type Category } from "./kinds";
import type { MoneyMonth, Person } from "./service";

/** Everyone tied for first place, and their score. */
export type Award = { people: Person[]; value: number };
export type Wrapped = {
  month: string;
  /** The month is still running. */
  soFar: boolean;
  meals: number;
  guestMeals: number;
  bazarPaisa: number;
  trips: number;
  ratePaisa: number | null;
  /** Most of their own meals, guests left out. */
  eater: Award | null;
  /** Most guest meals. */
  host: Award | null;
  /** Most bazar money, by the shopper. `trips` is theirs, or the first one's on a tie. */
  shopper: (Award & { trips: number }) | null;
  biggestBazar: { date: string; amountPaisa: number } | null;
  busiestKitchen: { date: string; meals: number } | null;
  /** Chicken, fish and beef that were bought, the biggest first. Null unless at least two were. */
  battle: { category: Category; amountPaisa: number }[] | null;
  you: { meals: number; percent: number; rank: number } | null;
};

const own = (day: Day | null) => (day ? Number(day.lunch) + Number(day.dinner) : 0);
const guests = (day: Day | null) => (day ? day.guestLunch + day.guestDinner : 0);
const eaten = (day: Day | null) => (day ? mealCount(day) : 0);

/** The people with the highest score above zero. */
function topOf(people: Person[], score: (p: Person) => number): Award | null {
  const best = Math.max(0, ...people.map(score));
  return best > 0 ? { people: people.filter((p) => score(p) === best), value: best } : null;
}

/** The first of the dates with the most. */
function biggest(totals: Map<string, number>): [string, number] | null {
  const sorted = [...totals].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
  return sorted[0]?.[1] > 0 ? sorted[0] : null;
}

/** `money` and `meals` must be the same month of the same mess. */
export function wrapMonth(money: MoneyMonth, meals: Pick<MonthMeals, "people" | "rows" | "total">): Wrapped {
  const index = new Map(meals.people.map((p, i) => [p.id, i]));
  const sumFor = (id: string, count: (day: Day | null) => number) => {
    const i = index.get(id);
    return i === undefined ? 0 : meals.rows.reduce((sum, row) => sum + count(row.days[i]), 0);
  };
  const people = money.people;

  const spent = new Map<string, number>();
  const tripsBy = new Map<string, number>();
  const byDate = new Map<string, number>();
  for (const trip of money.trips) {
    spent.set(trip.shopperId, (spent.get(trip.shopperId) ?? 0) + trip.totalPaisa);
    tripsBy.set(trip.shopperId, (tripsBy.get(trip.shopperId) ?? 0) + 1);
    byDate.set(trip.date, (byDate.get(trip.date) ?? 0) + trip.totalPaisa);
  }
  const shopper = topOf(people, (p) => spent.get(p.id) ?? 0);
  const bazar = biggest(byDate);
  const kitchen = biggest(new Map(meals.rows.map((row) => [row.date, row.total])));

  const fighters = money.byCategory.filter((c) => ["chicken", "fish", "beef"].includes(c.category));
  const me = people.find((p) => p.isYou);
  const mine = me ? sumFor(me.id, eaten) : 0;
  const totals = people.map((p) => sumFor(p.id, eaten));

  return {
    month: money.month,
    soFar: money.month === money.today.slice(0, 7),
    meals: meals.total,
    guestMeals: people.reduce((sum, p) => sum + sumFor(p.id, guests), 0),
    bazarPaisa: money.bazarPaisa,
    trips: money.trips.length,
    ratePaisa: mealRate(money.bazarPaisa, meals.total),
    eater: topOf(people, (p) => sumFor(p.id, own)),
    host: topOf(people, (p) => sumFor(p.id, guests)),
    shopper: shopper && { ...shopper, trips: tripsBy.get(shopper.people[0].id) ?? 0 },
    biggestBazar: bazar && { date: bazar[0], amountPaisa: bazar[1] },
    busiestKitchen: kitchen && { date: kitchen[0], meals: kitchen[1] },
    battle: fighters.length >= 2 ? fighters : null,
    you:
      me && meals.total > 0
        ? {
            meals: mine,
            percent: Math.round((mine / meals.total) * 100),
            rank: 1 + totals.filter((total) => total > mine).length,
          }
        : null,
  };
}
