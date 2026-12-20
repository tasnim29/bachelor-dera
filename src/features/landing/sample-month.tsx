"use client";

import { useState } from "react";
import { BasketArt } from "@/components/art/food";
import { button, textLink } from "@/components/ui/button";
import { Crumbs } from "@/components/ui/crumbs";
import { RollingNumber } from "@/components/ui/rolling-number";
import { useT } from "@/lib/i18n/client";

const START = { Rice: 540_000, Fish: 720_000, Vegetables: 540_000 };
const MEALS = 360;
type Item = keyof typeof START;
const ITEMS: { item: Item; add: number; bar: string }[] = [
  { item: "Rice", add: 108_000, bar: "bg-[#ffc23a]" },
  { item: "Fish", add: 72_000, bar: "bg-[#ff7f4a]" },
  { item: "Vegetables", add: 36_000, bar: "bg-leaf-deep" },
];

/** A working sample on the front page, so visitors see what the app does. */
export function SampleMonth() {
  const t = useT();
  const [spent, setSpent] = useState(START);
  const [taps, setTaps] = useState(0);
  const total = Object.values(spent).reduce((sum, paisa) => sum + paisa, 0);
  const most = Math.max(...Object.values(spent));
  return (
    <section aria-labelledby="sample-title" className="card grid gap-8 bg-surface p-5 sm:p-9 md:grid-cols-2">
      <div>
        <h2 id="sample-title" className="text-3xl leading-tight font-extrabold sm:text-4xl">
          {t("Add bazar, watch the meal rate")}
        </h2>
        <p className="mt-2 text-muted">{t("Try it with this sample month.")}</p>
        <div className="mt-6 flex items-center gap-4">
          <div className="relative shrink-0">
            <BasketArt className="size-28 sm:size-36" />
            {taps > 0 && <Crumbs key={taps} />}
          </div>
          <div className="min-w-0">
            <p className="font-bold">{t("Meal rate")}</p>
            <p aria-live="polite" className="font-display text-6xl font-extrabold text-accent sm:text-7xl">
              <RollingNumber text={t.taka(Math.round(total / MEALS))} />
            </p>
            <p className="mt-1 text-muted">
              {t("{amount} bazar, {count} meals", { amount: t.taka(total), count: MEALS })}
            </p>
          </div>
        </div>
      </div>
      <div>
        <ul className="space-y-4">
          {ITEMS.map(({ item, bar }, i) => (
            <li key={item}>
              <div className="flex justify-between gap-3 font-bold">
                <span>{t(item)}</span>
                <span className="tabular-nums">{t.taka(spent[item])}</span>
              </div>
              <div className="mt-1.5 h-4 overflow-hidden rounded-full bg-raised">
                <div
                  className={`fill-x h-full rounded-full ${bar}`}
                  style={{ "--i": i, scale: `${spent[item] / most} 1` } as React.CSSProperties}
                />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          {ITEMS.map(({ item, add }) => (
            <button
              key={item}
              type="button"
              className={button.quiet}
              onClick={() => {
                setTaps((n) => n + 1);
                setSpent((now) => ({ ...now, [item]: now[item] + add }));
              }}
            >
              {t(item)} {t.taka(add)}
            </button>
          ))}
          {taps > 0 && (
            <button
              type="button"
              className={textLink}
              onClick={() => {
                setTaps(0);
                setSpent(START);
              }}
            >
              {t("Start again")}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
