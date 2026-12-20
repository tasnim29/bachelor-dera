import type { CSSProperties } from "react";
import { BasketArt } from "@/components/art/food";
import { CategoryArt } from "@/components/art/small";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { button, textLink } from "@/components/ui/button";
import { Hero } from "@/components/ui/hero";
import { MonthNav } from "@/components/ui/month-nav";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Avatar } from "@/features/profile/avatar";
import { lastDayOf } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import type { Schedule } from "./duties";
import { CATEGORIES } from "./kinds";
import { ScheduleCard } from "./schedule-card";
import type { MoneyMonth, Trip } from "./service";
import { SpendingChart } from "./spending-chart";
import { TripDialog } from "./trip-dialog";

async function Items({ items }: { items: Trip["items"] }) {
  const t = await getT();
  return (
    <ul className="mt-3 space-y-1">
      {items.map(({ category, name, amountPaisa, quantityMilli }, i) => {
        const { label, unit } = CATEGORIES[category];
        return (
          <li key={i} className="flex items-center gap-2.5">
            <CategoryArt name={category} className="size-7" />
            <span className="min-w-0 flex-1 leading-snug break-words">
              {name ?? t(label)}
              {quantityMilli && (
                <span className="text-sm text-muted">
                  {" "}
                  {t.number(quantityMilli / 1000)} {unit && t(unit)}
                </span>
              )}
            </span>
            <span className="font-bold tabular-nums">{t.taka(amountPaisa)}</span>
          </li>
        );
      })}
    </ul>
  );
}

type Props = { money: MoneyMonth; rate: number | null; schedule: Schedule };

export async function BazarPage({ money, rate, schedule }: Props) {
  const t = await getT();
  const { month, today, trips, people, myId, isManager } = money;
  const thisMonth = today.slice(0, 7);
  const monthName = t.date(`${month}-01`, { month: "long" });
  const startDate = month === thisMonth ? today : lastDayOf(month);
  const form = { people, myId, isManager, usesDeposits: money.usesDeposits, today, startDate };
  const big = t.taka(money.bazarPaisa);
  return (
    <div className="space-y-6">
      <AutoRefresh />
      <Hero id="bazar-doodles" art={<BasketArt className="mx-auto size-44 sm:mt-4 sm:size-72" />}>
        <h1 className="text-2xl font-bold">{t("{month} bazar", { month: monthName })}</h1>
        <p className={`mt-2 font-display font-extrabold sm:text-7xl ${big.length > 7 ? "text-[2.75rem]" : "text-6xl"}`}>
          <RollingNumber text={big} />
        </p>
        <p className="mt-3 text-lg font-semibold">
          {rate === null || !money.bazarPaisa ? t("Add what you buy to see the meal rate.") : t("{amount} a meal so far", { amount: t.taka(rate) })}
        </p>
        <div className="mt-5">
          <TripDialog {...form} className={button.primary} />
        </div>
      </Hero>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <section aria-labelledby="trips-title" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="trips-title" className="text-2xl font-bold">
              {t.date(`${month}-01`, { month: "long", year: "numeric" })}
            </h2>
            <MonthNav path="/bazar" month={month} firstMonth={money.firstMonth} thisMonth={thisMonth} />
          </div>
          {trips.length === 0 && (
            <p className="card bg-surface p-6 text-lg font-bold">{t("No bazar written down for {month} yet.", { month: monthName })}</p>
          )}
          <ul className="space-y-4">
            {trips.map((trip, i) => {
              const shopper = people.find((p) => p.id === trip.shopperId);
              return (
                <li
                  key={trip.id}
                  className="rise card bg-surface p-4 sm:p-5"
                  style={{ "--i": Math.min(i, 8) } as CSSProperties}
                >
                  <div className="flex items-center gap-3">
                    {shopper && <Avatar name={shopper.name} image={shopper.image} />}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg leading-tight font-bold">
                        {t.date(trip.date, { weekday: "short", day: "numeric", month: "short" })}
                      </h3>
                      <p className="text-muted">{shopper?.isYou ? t("You went") : t("{name} went", { name: shopper?.name ?? "" })}</p>
                    </div>
                    <p className="font-display text-2xl font-extrabold tabular-nums">{t.taka(trip.totalPaisa)}</p>
                  </div>
                  <Items items={trip.items} />
                  {(trip.paidFrom === "shopper" || trip.canEdit) && (
                    <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
                      {trip.paidFrom === "shopper" ? (
                        <p className="rounded-control bg-leaf px-3 py-1 text-sm font-bold">
                          {t(shopper?.isYou ? "Paid by you" : "Paid by them")}
                        </p>
                      ) : (
                        <span />
                      )}
                      {trip.canEdit && <TripDialog {...form} trip={trip} className={textLink} />}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <div className="order-first min-w-0 space-y-5 lg:order-none">
          {month === thisMonth && <ScheduleCard schedule={schedule} />}
          {money.byCategory.length > 0 && (
            <section aria-labelledby="spending-title" className="rise card bg-surface p-4 sm:p-6">
              <h2 id="spending-title" className="mb-4 text-2xl font-bold">
                {t("Where the money went")}
              </h2>
              <SpendingChart spending={money.byCategory} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
