// A month with the one before it, for comparing. Free of any web framework so the mobile app can share it.
import { getMonth, type MonthMeals } from "@/features/meals/service";
import type { Db } from "@/db/types";
import { addMonths } from "@/lib/dates";
import { dhakaDate } from "@/lib/dhaka-date";
import { explainRate, figuresOf, type RateChange } from "./rate-change";
import { getMoney, type MoneyMonth } from "./service";

export type MonthPair = {
  money: MoneyMonth;
  meals: MonthMeals;
  /** Null in the mess's first month. */
  previous: { money: MoneyMonth; meals: MonthMeals } | null;
  /** Null until both months have meals. */
  rateChange: RateChange | null;
};

/** A month and the one before it. Every member can see it. */
export async function getMonthPair(db: Db, userId: string, wanted?: string, today = dhakaDate()): Promise<MonthPair | null> {
  const [money, meals] = await Promise.all([getMoney(db, userId, wanted, today), getMonth(db, userId, wanted, today)]);
  if (!money || !meals) return null;
  const before = addMonths(money.month, -1);
  if (before < money.firstMonth) return { money, meals, previous: null, rateChange: null };
  const [oldMoney, oldMeals] = await Promise.all([
    getMoney(db, userId, before, today),
    getMonth(db, userId, before, today),
  ]);
  if (!oldMoney || !oldMeals) return { money, meals, previous: null, rateChange: null };
  return {
    money,
    meals,
    previous: { money: oldMoney, meals: oldMeals },
    rateChange: explainRate(figuresOf(oldMoney, oldMeals), figuresOf(money, meals)),
  };
}
