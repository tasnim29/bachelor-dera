"use client";

import { useOptimistic, useState, useTransition } from "react";
import { FormError } from "@/components/ui/field";
import { changeMealAction } from "./actions";
import { MAX_GUESTS, type Change, type Day } from "./day";

type Props = {
  membershipId: string;
  date: string;
  /** Read out with each button, such as "Sunday 20 December". */
  label: string;
  day: Day;
  guests?: boolean;
};

/** Lunch and dinner switches for one day. They change at once and save in the background. */
export function DayControls({ membershipId, date, label, day, guests = false }: Props) {
  const [shown, showChange] = useOptimistic(day, (now, change: Change) => ({ ...now, ...change }));
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function change(next: Change) {
    setError(null);
    startTransition(async () => {
      showChange(next);
      let problem: string | null;
      try {
        problem = await changeMealAction(membershipId, date, next);
      } catch {
        problem = "That didn't save. Check your internet and try again.";
      }
      startTransition(() => setError(problem));
    });
  }

  return (
    <div className="min-w-0">
      <div className="grid grid-cols-2 gap-3">
        {(["lunch", "dinner"] as const).map((meal) => {
          const on = shown[meal];
          const field = meal === "lunch" ? "guestLunch" : "guestDinner";
          const count = shown[field];
          const name = meal === "lunch" ? "Lunch" : "Dinner";
          return (
            <div key={meal} className="min-w-0">
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label={`${name}, ${label}`}
                onClick={() => change({ [meal]: !on })}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-control border px-3 text-left transition duration-200 ease-out-quick active:scale-[0.97] ${guests ? "min-h-16 sm:px-4" : "min-h-11"} ${on ? "border-accent bg-accent-soft" : "border-line bg-raised text-muted"}`}
              >
                <span>
                  <span className="block font-semibold">{name}</span>
                  {guests && <span className="block text-sm">{on ? "Eating" : "Skipping"}</span>}
                </span>
                <span
                  aria-hidden="true"
                  className={`relative h-6 w-10 shrink-0 rounded-control transition-colors ${on ? "bg-accent" : "bg-control"}`}
                >
                  <span
                    className={`absolute top-1 left-1 size-4 rounded-[3px] transition-transform duration-300 ease-spring ${on ? "translate-x-4 bg-on-accent" : "bg-surface"}`}
                  />
                </span>
              </button>
              {guests && (
                <div
                  role="group"
                  aria-label={`${name} guests, ${label}`}
                  className="mt-2 flex items-center justify-between gap-1"
                >
                  <span className="text-sm text-muted">Guests</span>
                  <span className="flex items-center">
                    <button
                      type="button"
                      aria-label="One guest fewer"
                      disabled={count === 0}
                      onClick={() => change({ [field]: count - 1 })}
                      className="size-11 cursor-pointer rounded-control text-xl hover:bg-raised disabled:cursor-default disabled:opacity-35"
                    >
                      −
                    </button>
                    <span aria-live="polite" className="min-w-6 text-center font-semibold tabular-nums">
                      {count}
                    </span>
                    <button
                      type="button"
                      aria-label="One more guest"
                      disabled={count === MAX_GUESTS}
                      onClick={() => change({ [field]: count + 1 })}
                      className="size-11 cursor-pointer rounded-control text-xl hover:bg-raised disabled:cursor-default disabled:opacity-35"
                    >
                      +
                    </button>
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <FormError>{error}</FormError>
    </div>
  );
}
