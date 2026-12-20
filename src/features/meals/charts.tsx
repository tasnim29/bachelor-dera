import type { CSSProperties } from "react";
import { Avatar } from "@/features/profile/avatar";
import { formatDate } from "@/lib/dates";
import type { MonthMeals, PlannedDay } from "./service";

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/** Meals to cook for each of the next seven days. */
export function WeekChart({ days }: { days: PlannedDay[] }) {
  const most = Math.max(1, ...days.map((d) => d.lunches + d.dinners));
  return (
    <>
      <p className="flex flex-wrap gap-x-5 font-semibold text-muted">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3.5 rounded bg-[#ffc23a]" /> Lunch
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3.5 rounded bg-[#ff7f4a]" /> Dinner
        </span>
      </p>
      <ul className="mt-4 grid min-h-52 flex-1 grid-cols-7 gap-1.5 sm:gap-3">
        {days.map(({ date, lunches, dinners }, i) => (
          <li key={date} className="group flex min-w-0 flex-col items-center text-center">
            <span className="sr-only">
              {formatDate(date, { weekday: "long" })}: {lunches} lunch, {dinners} dinner
            </span>
            <span aria-hidden="true" className="font-display text-lg leading-none font-bold transition-transform duration-300 ease-spring group-hover:-translate-y-1 group-hover:scale-125">
              {lunches + dinners}
            </span>
            <span aria-hidden="true" className="mt-1.5 flex w-full max-w-12 flex-1 flex-col justify-end">
              <span
                className="fill-y flex flex-col overflow-hidden rounded-xl"
                style={vars({ "--i": i, height: `${((lunches + dinners) / most) * 100}%` })}
              >
                <span className="bg-[#ff7f4a]" style={{ flex: dinners }} />
                <span className="bg-[#ffc23a]" style={{ flex: lunches }} />
              </span>
            </span>
            <span aria-hidden="true" className={`mt-2 text-sm font-bold ${i ? "text-muted" : "text-accent"}`}>
              {i ? formatDate(date, { weekday: "short" }) : "Today"}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Everyone's total this month, biggest first. */
export function EatersChart({ people }: { people: MonthMeals["people"] }) {
  const ranked = [...people].sort((a, b) => b.total - a.total);
  const most = Math.max(1, ranked[0]?.total ?? 1);
  return (
    <ol className="space-y-3">
      {ranked.map((person, i) => (
        <li key={person.id} className="group flex items-center gap-3">
          <Avatar
            username={person.username}
            image={person.image}
            className="size-11 text-lg transition-transform duration-300 ease-spring group-hover:scale-110 group-hover:-rotate-6"
          />
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline justify-between gap-3">
              <span className="truncate font-bold">{person.isYou ? "You" : `@${person.username}`}</span>
              <span className="font-display text-lg leading-tight font-bold tabular-nums">{person.total}</span>
            </p>
            <span aria-hidden="true" className="mt-1 block h-3 overflow-hidden rounded-full bg-raised">
              <span
                className={`fill-x block h-full rounded-full ${person.isYou ? "bg-accent" : "bg-leaf-deep"}`}
                style={vars({ "--i": i, scale: `${person.total / most} 1` })}
              />
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
