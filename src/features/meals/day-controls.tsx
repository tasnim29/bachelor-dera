"use client";

import { useOptimistic, useState, useTransition } from "react";
import { BowlArt, PlateArt } from "@/components/art/food";
import { Crumbs } from "@/components/ui/crumbs";
import { FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { changeMealAction } from "./actions";
import { MAX_GUESTS, type Change, type Day } from "./day";

type Props = {
  membershipId: string;
  date: string;
  /** Read out with each button, such as "Sunday 20 December". */
  label: string;
  day: Day;
  /** Big picture cards with guests, or small switches for a list of days. */
  big?: boolean;
};

const MEALS = [
  { meal: "lunch", guests: "guestLunch", name: "Lunch", tint: "bg-lemon", Art: PlateArt },
  { meal: "dinner", guests: "guestDinner", name: "Dinner", tint: "bg-peach", Art: BowlArt },
] as const;

const step =
  "press grid size-11 cursor-pointer place-items-center rounded-control border-2 border-line bg-surface text-xl leading-none font-bold [--edge:var(--color-line)] disabled:cursor-default disabled:opacity-40";

/** Lunch and dinner switches for one day. They change at once and save in the background. */
export function DayControls({ membershipId, date, label, day, big = false }: Props) {
  const t = useT();
  const [shown, showChange] = useOptimistic(day, (now, change: Change) => ({ ...now, ...change }));
  const [error, setError] = useState<string | null>(null);
  const [burst, setBurst] = useState({ lunch: 0, dinner: 0 });
  const [, startTransition] = useTransition();

  function change(next: Change) {
    setError(null);
    startTransition(async () => {
      showChange(next);
      let problem: string | null;
      try {
        problem = await changeMealAction(membershipId, date, next);
      } catch {
        problem = t("That didn't save. Check your internet and try again.");
      }
      startTransition(() => setError(problem));
    });
  }

  return (
    <div className="min-w-0">
      <div className={`grid grid-cols-2 ${big ? "gap-3 sm:gap-4" : "gap-2"}`}>
        {MEALS.map(({ meal, guests, name: title, tint, Art }) => {
          const name = t(title);
          const on = shown[meal];
          const count = shown[guests];
          const toggle = () => {
            if (!on) setBurst((now) => ({ ...now, [meal]: now[meal] + 1 }));
            change({ [meal]: !on });
          };
          if (!big) {
            return (
              <button
                key={meal}
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`${name}, ${label}`}
                onClick={toggle}
                className={`flex min-h-12 min-w-0 cursor-pointer items-center gap-1 rounded-control px-1.5 text-left text-[0.9375rem] sm:gap-1.5 sm:px-2 sm:text-base font-bold transition duration-200 active:scale-95 ${on ? tint : "bg-raised text-muted"}`}
              >
                <Art className="size-8 shrink-0 sm:size-9" full={on} />
                <span className={on ? "" : "line-through decoration-2"}>{name}</span>
              </button>
            );
          }
          return (
            <div key={meal} className={`min-w-0 rounded-card transition-colors duration-300 ${on ? tint : "bg-raised"}`}>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`${name}, ${label}`}
                onClick={toggle}
                className="group relative flex w-full cursor-pointer flex-col items-center rounded-card px-2 pt-4 transition-transform duration-200 active:scale-95"
              >
                <span className="transition-transform duration-500 ease-spring group-hover:-rotate-3 group-hover:scale-105">
                  <Art className="size-28 sm:size-40 lg:size-44" full={on} />
                </span>
                {burst[meal] > 0 && <Crumbs key={burst[meal]} />}
                <span className="mt-2 font-display text-xl leading-tight font-bold">{name}</span>
                <span className={`mt-1.5 rounded-control px-3 py-1 text-sm font-bold ${on ? "bg-leaf-deep text-surface" : "bg-surface text-muted"}`}>
                  {on ? t("Eating") : t("Skipping")}
                </span>
              </button>
              <div
                role="group"
                aria-label={t("{meal} guests, {day}", { meal: name, day: label })}
                className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 pt-3 pb-4"
              >
                <span className="text-sm font-semibold">{t("Guests")}</span>
                <span className="flex items-center gap-1">
                  <button type="button" aria-label={t("One guest fewer")} disabled={count === 0} onClick={() => change({ [guests]: count - 1 })} className={step}>
                    −
                  </button>
                  <span aria-live="polite" className="min-w-8 text-center font-display text-xl font-bold">
                    {t.number(count)}
                  </span>
                  <button type="button" aria-label={t("One more guest")} disabled={count === MAX_GUESTS} onClick={() => change({ [guests]: count + 1 })} className={step}>
                    +
                  </button>
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className={error ? "mt-2" : ""}>
        <FormError>{error}</FormError>
      </div>
    </div>
  );
}
