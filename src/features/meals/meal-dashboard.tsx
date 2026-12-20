import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BasketArt, PlateArt, PotArt } from "@/components/art/food";
import { textLink } from "@/components/ui/button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { formatDate } from "@/lib/dates";
import { EatersChart, WeekChart } from "./charts";
import { DayControls } from "./day-controls";
import type { MonthMeals, Upcoming } from "./service";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

type StatProps = { name: string; value: number; note: string; tint: string; art: ReactNode; i: number };

function Stat({ name, value, note, tint, art, i }: StatProps) {
  return (
    <div style={order(i)} className="rise">
      <div className={`card lift flex h-full items-center gap-3 overflow-hidden py-4 pr-3 pl-5 ${tint}`}>
        <dl className="min-w-0 flex-1">
          <dt className="leading-snug font-bold">{name}</dt>
          <dd>
            <span className="font-display text-5xl font-extrabold">
              <RollingNumber text={String(value)} />
            </span>
            <span className="mt-1 block text-sm font-semibold">{note}</span>
          </dd>
        </dl>
        <div className="art shrink-0">{art}</div>
      </div>
    </div>
  );
}

/** The meal part of the mess's front page: today, this month and the week ahead. */
export function MealDashboard({ upcoming, month }: { upcoming: Upcoming; month: MonthMeals }) {
  const [today] = upcoming.days;
  const label = formatDate(today.date, { weekday: "long", day: "numeric", month: "long" });
  const monthName = formatDate(today.date, { month: "long" });
  const mine = month.people.find((p) => p.isYou);
  const art = "size-24 sm:size-28";
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="today-title" style={order(1)} className="rise card bg-surface p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4">
            <div>
              <h2 id="today-title" className="text-2xl font-bold">
                Are you eating today?
              </h2>
              <p className="text-muted">
                Cooking for {today.lunches} at lunch, {today.dinners} at dinner
              </p>
            </div>
            <Link href="/meals" className={textLink}>
              All meals
            </Link>
          </div>
          <DayControls membershipId={upcoming.membershipId} date={today.date} label={label} day={today.mine} big />
        </section>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <Stat i={2} name="Your meals" value={mine?.total ?? 0} note={`in ${monthName} so far`} tint="bg-leaf" art={<PlateArt className={art} />} />
          <Stat i={3} name="Everyone's meals" value={month.total} note={`in ${monthName} so far`} tint="bg-lemon" art={<PotArt className={art} />} />
          <div style={order(4)} className="rise sm:col-span-2 lg:col-span-1">
            <div className="card lift flex h-full items-center gap-3 bg-peach py-4 pr-3 pl-5">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl leading-tight font-bold">Bazar is coming next</h2>
                <p className="mt-1 text-sm font-semibold">Then this page shows your meal rate.</p>
              </div>
              <div className="art shrink-0">
                <BasketArt className={art} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="week-title" style={order(5)} className="rise card flex flex-col bg-surface p-4 sm:p-6">
          <h2 id="week-title" className="mb-1 text-2xl font-bold">
            Meals to cook this week
          </h2>
          <WeekChart days={upcoming.days} />
        </section>
        <section aria-labelledby="eaters-title" style={order(6)} className="rise card bg-surface p-4 sm:p-6">
          <h2 id="eaters-title" className="mb-4 text-2xl font-bold">
            Who&apos;s eaten most in {monthName}?
          </h2>
          <EatersChart people={month.people} />
        </section>
      </div>
    </>
  );
}
