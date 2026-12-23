// The words that explain why the meal rate changed. Pure, and shared by the website and the mobile app.
import type { T } from "@/lib/i18n";
import { CATEGORIES, type Category } from "./kinds";
import type { CategoryChange, RateChange } from "./rate-change";

/** Shown at most, biggest first. The rest are added up as "Everything else". */
const SHOWN = 4;

export const signedTaka = (paisa: number, t: T) => `${paisa > 0 ? "+" : paisa < 0 ? "−" : ""}${t.taka(Math.abs(paisa))}`;
const oneDecimal = (value: number, t: T) => t.number(Math.round(value * 10) / 10);

function unitPrice(paisa: number, unit: NonNullable<CategoryChange["price"]>["unit"], t: T) {
  const amount = t.taka(paisa);
  return unit === "kg" ? t("{amount} a kg", { amount }) : unit === "litre" ? t("{amount} a litre", { amount }) : t("{amount} each", { amount });
}

function details(change: CategoryChange, t: T): string[] {
  const lines = [t("Spent {now} a day, was {before}.", { now: t.taka(change.perDayPaisa.now), before: t.taka(change.perDayPaisa.before) })];
  const { price, perMeal } = change;
  if (price && price.nowPaisa !== price.beforePaisa) {
    const values = {
      now: unitPrice(price.nowPaisa, price.unit, t),
      before: unitPrice(price.beforePaisa, price.unit, t),
      amount: t.taka(Math.abs(price.effectPaisa)),
    };
    lines.push(
      price.effectPaisa >= 0
        ? t("Price {now}, was {before}. That alone adds {amount} to every meal.", values)
        : t("Price {now}, was {before}. That alone takes {amount} off every meal.", values),
    );
  }
  if (perMeal) {
    if (perMeal.unit === "pcs") {
      lines.push(t("{now} for every 10 meals, was {before}.", { now: oneDecimal(perMeal.now / 100, t), before: oneDecimal(perMeal.before / 100, t) }));
    } else {
      const values = { now: t.number(Math.round(perMeal.now)), before: t.number(Math.round(perMeal.before)) };
      lines.push(perMeal.unit === "kg" ? t("{now} g for every meal, was {before} g.", values) : t("{now} ml for every meal, was {before} ml.", values));
    }
  }
  return lines;
}

export type RateRow = {
  /** "meals", a category, or "rest" for everything else added up. */
  key: "meals" | "rest" | Category;
  name: string;
  /** What it added to every meal, in paisa. Below zero when it took something off. */
  effect: number;
  lines: string[];
};

/** The heading, the summary, each part biggest first, and a note, in the person's language. */
export function describeRateChange(change: RateChange, month: string, previous: string, soFar: boolean, t: T) {
  const name = (m: string) => t.date(`${m}-01`, { month: "long" });
  const values = { now: t.taka(change.nowPaisa), before: t.taka(change.beforePaisa), month: name(month), previous: name(previous) };
  const shown = change.categories.slice(0, SHOWN);
  const rest = change.categories.slice(SHOWN).reduce((sum, c) => sum + c.effectPaisa, 0);
  const fewer = change.mealsPerDay.now < change.mealsPerDay.before;
  const perDay = { now: oneDecimal(change.mealsPerDay.now, t), before: oneDecimal(change.mealsPerDay.before, t) };

  const rows: RateRow[] = [
    ...(change.mealsEffectPaisa
      ? [
          {
            key: "meals" as const,
            name: fewer ? t("Fewer meals a day") : t("More meals a day"),
            effect: change.mealsEffectPaisa,
            lines: [
              fewer
                ? t("{now} meals a day, was {before}. The same bazar shared by fewer meals costs more for each one.", perDay)
                : t("{now} meals a day, was {before}. The same bazar shared by more meals costs less for each one.", perDay),
            ],
          },
        ]
      : []),
    ...shown.map((c) => ({ key: c.category, name: t(CATEGORIES[c.category].label), effect: c.effectPaisa, lines: details(c, t) })),
    ...(rest ? [{ key: "rest" as const, name: t("Everything else"), effect: rest, lines: [] }] : []),
  ];
  rows.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));

  return {
    title:
      change.changePaisa > 0
        ? t("Why the meal rate went up")
        : change.changePaisa < 0
          ? t("Why the meal rate went down")
          : t("The meal rate stayed the same"),
    summary: soFar
      ? t("{now} a meal in {month} so far, {before} in {previous}.", values)
      : t("{now} a meal in {month}, {before} in {previous}.", values),
    rows,
    note: [
      soFar && change.days.now < 7 ? t("Only {count} days so far, so this can still change a lot.", { count: change.days.now }) : null,
      t("It compares numbers only, never people."),
    ]
      .filter(Boolean)
      .join(" "),
  };
}
