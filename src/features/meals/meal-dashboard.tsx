import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BasketArt, PlateArt, WalletArt } from "@/components/art/food";
import { textLink } from "@/components/ui/button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { balanceText } from "@/features/money/balances";
import { workOutHisab } from "@/features/money/hisab";
import type { MoneyMonth } from "@/features/money/service";
import { SpendingChart } from "@/features/money/spending-chart";
import { formatDate } from "@/lib/dates";
import { formatTaka } from "@/lib/money";
import { EatersChart, WeekChart } from "./charts";
import { DayControls } from "./day-controls";
import type { MonthMeals, Upcoming } from "./service";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

type StatProps = { name: string; value: string | number; note: string; tint: string; art: ReactNode; i: number };

function Stat({ name, value, note, tint, art, i }: StatProps) {
  const text = String(value);
  return (
    <div style={order(i)} className="rise">
      <div className={`card lift flex h-full items-center gap-3 overflow-hidden py-4 pr-3 pl-5 ${tint}`}>
        <dl className="min-w-0 flex-1">
          <dt className="leading-snug font-bold">{name}</dt>
          <dd>
            <span className={`font-display font-extrabold ${text.length > 5 ? "text-3xl sm:text-4xl" : "text-5xl"}`}>
              <RollingNumber text={text} />
            </span>
            <span className="mt-1 block text-sm font-semibold">{note}</span>
          </dd>
        </dl>
        <div className="art shrink-0">{art}</div>
      </div>
    </div>
  );
}

type Props = { upcoming: Upcoming; month: MonthMeals; money: MoneyMonth };

/** The mess's front page: today's meals, this month in numbers and the week ahead. */
export function MealDashboard({ upcoming, month, money }: Props) {
  const [today] = upcoming.days;
  const label = formatDate(today.date, { weekday: "long", day: "numeric", month: "long" });
  const monthName = formatDate(today.date, { month: "long" });
  const mine = month.people.find((p) => p.isYou);
  const hisab = workOutHisab(money, month);
  const rate = hisab.ratePaisa;
  const balance = balanceText(hisab.you);
  const art = "size-24 sm:size-28";
  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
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
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <Stat i={2} name="Your meals" value={mine?.total ?? 0} note={`in ${monthName} so far`} tint="bg-leaf" art={<PlateArt className={art} />} />
          <Link href="/hisab" style={order(3)} className="rise block rounded-card">
            <Stat
              i={0}
              name={`${balance.words} so far`}
              value={balance.amount ?? formatTaka(0)}
              note={rate && money.bazarPaisa ? `Meal rate ${formatTaka(rate)}` : "See the hisab"}
              tint="bg-lemon"
              art={<WalletArt className={art} />}
            />
          </Link>
          <Link href="/bazar" style={order(4)} className="rise block rounded-card sm:col-span-2 lg:col-span-1">
            <Stat
              i={0}
              name={`${monthName} bazar`}
              value={formatTaka(money.bazarPaisa)}
              note={rate && money.bazarPaisa ? `${month.total} meals so far` : "Add what you buy"}
              tint="bg-peach"
              art={<BasketArt className={art} />}
            />
          </Link>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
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
        {money.byCategory.length > 0 && (
          <section aria-labelledby="spending-title" style={order(7)} className="rise card bg-surface p-4 sm:p-6 lg:col-span-2">
            <h2 id="spending-title" className="mb-4 text-2xl font-bold">
              Where the bazar money went
            </h2>
            <SpendingChart spending={money.byCategory} className="md:grid-cols-2" />
          </section>
        )}
      </div>
    </>
  );
}
