"use client";

import { useState } from "react";
import { button } from "@/components/ui/button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { formatTaka } from "@/lib/money";

const START = { Rice: 540_000, Fish: 720_000, Vegetables: 540_000 };
const MEALS = 360;
type Item = keyof typeof START;
const ADD: [Item, number][] = [
  ["Fish", 72_000],
  ["Rice", 108_000],
  ["Vegetables", 36_000],
];

/** A working sample on the front page, so visitors see what the app does. */
export function SampleMonth() {
  const [spent, setSpent] = useState(START);
  const total = Object.values(spent).reduce((sum, paisa) => sum + paisa, 0);
  const most = Math.max(...Object.values(spent));
  return (
    <section
      aria-labelledby="sample-title"
      className="rounded-card border border-panel-line bg-panel p-5 text-on-panel sm:p-7"
    >
      <h2 id="sample-title" className="text-panel-muted">
        Meal rate in a sample month
      </h2>
      <p aria-live="polite" className="mt-2 text-7xl font-semibold tracking-tight text-rate sm:text-8xl">
        <RollingNumber text={formatTaka(Math.round(total / MEALS))} />
      </p>
      <p className="mt-3 text-panel-muted tabular-nums">
        {formatTaka(total)} bazar, {MEALS} meals
      </p>
      <ul className="mt-6 space-y-3">
        {(Object.keys(spent) as Item[]).map((item) => (
          <li key={item}>
            <div className="flex justify-between gap-3">
              <span>{item}</span>
              <span className="font-medium tabular-nums">{formatTaka(spent[item])}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-panel-line">
              <div
                className="h-full origin-left rounded-full bg-glow transition-transform duration-700 ease-out-quick motion-reduce:transition-none"
                style={{ transform: `scaleX(${spent[item] / most})` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 font-medium">Add some bazar and watch the rate</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {ADD.map(([item, paisa]) => (
          <button
            key={item}
            type="button"
            className={button.onPanelQuiet}
            onClick={() => setSpent((now) => ({ ...now, [item]: now[item] + paisa }))}
          >
            {item} {formatTaka(paisa)}
          </button>
        ))}
        {total !== 1_800_000 && (
          <button
            type="button"
            className="min-h-11 cursor-pointer px-2 font-medium text-panel-muted underline underline-offset-4 hover:text-on-panel"
            onClick={() => setSpent(START)}
          >
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
