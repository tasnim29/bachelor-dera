import type { CSSProperties, ReactNode } from "react";
import { PotArt } from "@/components/art/food";
import { CategoryArt } from "@/components/art/small";
import type { T } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { CATEGORIES } from "./kinds";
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

type Props = { change: RateChange; month: string; previous: string; soFar: boolean };

/** Why the meal rate went up or down since last month. Compares numbers only, never people. */
export async function RateChangeCard({ change, month, previous, soFar }: Props) {
  const t = await getT();
  const name = (m: string) => t.date(`${m}-01`, { month: "long" });
  const values = { now: t.taka(change.nowPaisa), before: t.taka(change.beforePaisa), month: name(month), previous: name(previous) };
  const shown = change.categories.slice(0, SHOWN);
  const rest = change.categories.slice(SHOWN).reduce((sum, c) => sum + c.effectPaisa, 0);
  const fewer = change.mealsPerDay.now < change.mealsPerDay.before;
  const perDay = { now: oneDecimal(change.mealsPerDay.now, t), before: oneDecimal(change.mealsPerDay.before, t) };

  const rows: { key: string; art: ReactNode; name: string; effect: number; lines: string[] }[] = [
    ...(change.mealsEffectPaisa
      ? [
          {
            key: "meals",
            art: <PotArt className="size-11" />,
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
    ...shown.map((c) => ({
      key: c.category,
      art: <CategoryArt name={c.category} className="size-11" />,
      name: t(CATEGORIES[c.category].label),
      effect: c.effectPaisa,
      lines: details(c, t),
    })),
    ...(rest ? [{ key: "rest", art: <span className="block size-11" />, name: t("Everything else"), effect: rest, lines: [] }] : []),
  ];
  rows.sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));

  return (
    <section aria-labelledby="rate-change-title" className="rise card bg-surface p-4 sm:p-6">
      <h2 id="rate-change-title" className="text-2xl font-bold">
        {change.changePaisa > 0
          ? t("Why the meal rate went up")
          : change.changePaisa < 0
            ? t("Why the meal rate went down")
            : t("The meal rate stayed the same")}
      </h2>
      <p className="mt-1 text-muted">
        {soFar
          ? t("{now} a meal in {month} so far, {before} in {previous}.", values)
          : t("{now} a meal in {month}, {before} in {previous}.", values)}
      </p>
      {change.changePaisa !== 0 && (
        <p className={`mt-3 font-display text-4xl font-extrabold ${change.changePaisa > 0 ? "text-danger" : "text-leaf-deep"}`}>
          {signedTaka(change.changePaisa, t)}
        </p>
      )}
      {rows.length > 0 && (
        <>
          <h3 className="mt-4 font-bold">{t("What each part added to every meal:")}</h3>
          <ul className="divide-y-2 divide-line">
            {rows.map(({ key, ...row }, i) => (
              <li key={key} style={{ "--i": i } as CSSProperties} className="rise flex items-start gap-3 py-3">
                <span aria-hidden="true" className="shrink-0">
                  {row.art}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline justify-between gap-3 font-bold">
                    <span className="break-words">{row.name}</span>
                    <span
                      className={`shrink-0 font-display text-xl leading-tight tabular-nums ${row.effect > 0 ? "text-danger" : "text-leaf-deep"}`}
                    >
                      {signedTaka(row.effect, t)}
                    </span>
                  </p>
                  {row.lines.map((line) => (
                    <p key={line} className="text-sm text-muted">
                      {line}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-sm text-muted">
        {soFar && change.days.now < 7 && `${t("Only {count} days so far, so this can still change a lot.", { count: change.days.now })} `}
        {t("It compares numbers only, never people.")}
      </p>
    </section>
  );
}
