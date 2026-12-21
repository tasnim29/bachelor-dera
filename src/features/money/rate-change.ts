// Why the meal rate changed from one month to the next. Pure, so it is fully tested and shared with the mobile app.
import type { MonthMeals } from "@/features/meals/service";
import { CATEGORIES, mealRate, type Category } from "./kinds";
import type { MoneyMonth } from "./service";

export type CategoryFigures = {
  amountPaisa: number;
  /** Lines with a quantity written down, so a price per unit is known. */
  pricedPaisa: number;
  pricedMilli: number;
  /** Every line had a quantity, so the amount bought is known. */
  allPriced: boolean;
};
export type MonthFigures = {
  meals: number;
  /** Days anyone lived here, up to today in a running month. */
  days: number;
  categories: Partial<Record<Category, CategoryFigures>>;
};

/** The bazar and meals of one month, ready to compare. */
export function figuresOf(money: Pick<MoneyMonth, "trips">, meals: Pick<MonthMeals, "total" | "rows">): MonthFigures {
  const categories: MonthFigures["categories"] = {};
  for (const item of money.trips.flatMap((trip) => trip.items)) {
    const c = (categories[item.category] ??= { amountPaisa: 0, pricedPaisa: 0, pricedMilli: 0, allPriced: true });
    c.amountPaisa += item.amountPaisa;
    if (item.quantityMilli && CATEGORIES[item.category].unit) {
      c.pricedPaisa += item.amountPaisa;
      c.pricedMilli += item.quantityMilli;
    } else c.allPriced = false;
  }
  return { meals: meals.total, days: meals.rows.length, categories };
}

/**
 * Rounds each value to a whole number so that they add up to `total`.
 * The values must add up to about `total` already. Leftovers go to the biggest fractions.
 */
export function roundToTotal(values: number[], total: number): number[] {
  if (!values.length) return [];
  const out = values.map(Math.floor);
  const order = values.map((_, i) => i).sort((a, b) => values[b] - out[b] - (values[a] - out[a]) || a - b);
  let left = total - out.reduce((a, b) => a + b, 0);
  for (let k = 0; left > 0; k++, left--) out[order[k % order.length]]++;
  for (let k = 0; left < 0; k++, left++) out[order[order.length - 1 - (k % order.length)]]--;
  return out;
}

type Unit = NonNullable<(typeof CATEGORIES)[Category]["unit"]>;
export type CategoryChange = {
  category: Category;
  /** What this category added to every meal. Below zero when it took something off. */
  effectPaisa: number;
  perDayPaisa: { before: number; now: number };
  /** Only when both months have quantities written down. Prices are per kg, litre or piece. */
  price: { unit: Unit; beforePaisa: number; nowPaisa: number; effectPaisa: number } | null;
  /** Thousandths of the unit for every meal, only when every line in both months has a quantity. */
  perMeal: { unit: Unit; before: number; now: number } | null;
};
export type RateChange = {
  beforePaisa: number;
  nowPaisa: number;
  changePaisa: number;
  days: { before: number; now: number };
  mealsPerDay: { before: number; now: number };
  /** What fewer or more meals a day added to every meal. */
  mealsEffectPaisa: number;
  /** Biggest effect first. The effects and `mealsEffectPaisa` add up exactly to `changePaisa`. */
  categories: CategoryChange[];
};

const NONE: CategoryFigures = { amountPaisa: 0, pricedPaisa: 0, pricedMilli: 0, allPriced: true };

/**
 * Splits the change in the meal rate into its causes. The rate is bazar a day divided by meals a day, so:
 * - fewer or more meals a day change what last month's bazar costs for each meal;
 * - each category's spending a day, shared by this month's meals a day, adds the rest.
 * Comparing by the day keeps a running month fair against a whole one. Null until both months have meals.
 */
export function explainRate(before: MonthFigures, now: MonthFigures): RateChange | null {
  if (!before.meals || !now.meals || !before.days || !now.days) return null;
  const total = (m: MonthFigures) => Object.values(m.categories).reduce((sum, c) => sum + c.amountPaisa, 0);
  const beforePaisa = mealRate(total(before), before.meals)!;
  const nowPaisa = mealRate(total(now), now.meals)!;
  const scale = now.days / before.days;

  const keys = (Object.keys(CATEGORIES) as Category[]).filter((c) => before.categories[c] || now.categories[c]);
  const exact = [
    (total(before) * scale) / now.meals - total(before) / before.meals,
    ...keys.map((c) => ((now.categories[c] ?? NONE).amountPaisa - (before.categories[c] ?? NONE).amountPaisa * scale) / now.meals),
  ];
  const [mealsEffectPaisa, ...effects] = roundToTotal(exact, nowPaisa - beforePaisa);

  const categories = keys.map((category, i): CategoryChange => {
    const [b, n] = [before.categories[category] ?? NONE, now.categories[category] ?? NONE];
    const unit = CATEGORIES[category].unit;
    const per = (c: CategoryFigures) => c.pricedPaisa / c.pricedMilli;
    const priced = unit && b.pricedMilli > 0 && n.pricedMilli > 0;
    const counted = unit && b.amountPaisa > 0 && n.amountPaisa > 0 && b.allPriced && n.allPriced;
    return {
      category,
      effectPaisa: effects[i],
      perDayPaisa: { before: Math.round(b.amountPaisa / before.days), now: Math.round(n.amountPaisa / now.days) },
      price: priced
        ? {
            unit,
            beforePaisa: Math.round(per(b) * 1000),
            nowPaisa: Math.round(per(n) * 1000),
            effectPaisa: Math.round(((per(n) - per(b)) * n.pricedMilli) / now.meals),
          }
        : null,
      perMeal: counted ? { unit, before: b.pricedMilli / before.meals, now: n.pricedMilli / now.meals } : null,
    };
  });

  return {
    beforePaisa,
    nowPaisa,
    changePaisa: nowPaisa - beforePaisa,
    days: { before: before.days, now: now.days },
    mealsPerDay: { before: before.meals / before.days, now: now.meals / now.days },
    mealsEffectPaisa,
    categories: categories
      .filter((c) => c.effectPaisa !== 0)
      .sort((a, b) => Math.abs(b.effectPaisa) - Math.abs(a.effectPaisa)),
  };
}
