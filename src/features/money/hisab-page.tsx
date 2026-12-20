import type { CSSProperties } from "react";
import { WalletArt } from "@/components/art/food";
import { BillArt } from "@/components/art/small";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { button, textLink } from "@/components/ui/button";
import { Hero } from "@/components/ui/hero";
import { MonthNav } from "@/components/ui/month-nav";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Avatar } from "@/features/profile/avatar";
import { formatDate, lastDayOf } from "@/lib/dates";
import { formatTaka } from "@/lib/money";
import { BillDialog, DepositDialog } from "./hisab-dialogs";
import { BILLS, mealRate } from "./kinds";
import type { MoneyMonth, Person } from "./service";

const short = (date: string) => formatDate(date, { day: "numeric", month: "short" });
const sum = (rows: { amountPaisa: number }[]) => rows.reduce((total, row) => total + row.amountPaisa, 0);
const who = (person?: Person) => (person?.isYou ? "You" : `@${person?.username}`);

export function HisabPage({ money, meals }: { money: MoneyMonth; meals: number }) {
  const { month, today, people, deposits, bills, isManager, myId } = money;
  const thisMonth = today.slice(0, 7);
  const monthName = formatDate(`${month}-01`, { month: "long" });
  const form = { people, today, startDate: month === thisMonth ? today : lastDayOf(month) };
  const given = people
    .map((person) => ({ person, amountPaisa: sum(deposits.filter((d) => d.membershipId === person.id)) }))
    .sort((a, b) => b.amountPaisa - a.amountPaisa);
  const most = given[0]?.amountPaisa || 1;

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <Hero id="hisab-doodles" art={<WalletArt className="mx-auto size-44 sm:mt-4 sm:size-72" />}>
        <h1 className="text-2xl font-bold">{monthName} meal rate</h1>
        <p className="mt-2 font-display text-7xl font-extrabold sm:text-8xl">
          <RollingNumber text={formatTaka(mealRate(money.bazarPaisa, meals) ?? 0)} />
        </p>
        <p className="mt-4 text-lg font-semibold">
          {formatTaka(money.bazarPaisa)} bazar shared by {meals} {meals === 1 ? "meal" : "meals"}
          {month === thisMonth && " so far"}
        </p>
      </Hero>

      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="font-display text-2xl font-bold">
          {formatDate(`${month}-01`, { month: "long", year: "numeric" })}
        </p>
        <MonthNav path="/hisab" month={month} firstMonth={money.firstMonth} thisMonth={thisMonth} />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section aria-labelledby="deposits-title" className="rise card min-w-0 bg-surface p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="deposits-title" className="text-2xl font-bold">
                Deposits
              </h2>
              <p className="font-semibold text-muted">{formatTaka(sum(deposits))} in total</p>
            </div>
            {isManager && <DepositDialog {...form} className={button.primary} />}
          </div>
          <ul className="space-y-3">
            {given.map(({ person, amountPaisa }, i) => (
              <li key={person.id} className="flex items-center gap-3">
                <Avatar username={person.username} image={person.image} className="size-11 text-lg" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-bold">{who(person)}</span>
                    <span className="font-display text-lg leading-tight font-bold tabular-nums">
                      {formatTaka(amountPaisa)}
                    </span>
                  </p>
                  <span aria-hidden="true" className="mt-1 block h-3 overflow-hidden rounded-full bg-raised">
                    <span
                      className={`fill-x block h-full rounded-full ${person.isYou ? "bg-accent" : "bg-leaf-deep"}`}
                      style={{ "--i": i, scale: `${amountPaisa / most} 1` } as CSSProperties}
                    />
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {deposits.length > 0 && (
            <>
              <h3 className="mt-6 text-xl font-bold">Every deposit</h3>
              <ul className="divide-y-2 divide-line">
                {deposits.map((deposit) => (
                  <li key={deposit.id} className="flex min-h-13 items-center gap-3 py-1">
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className="font-bold break-words">
                        {who(people.find((p) => p.id === deposit.membershipId))}
                      </span>{" "}
                      <span className="text-muted">
                        {short(deposit.date)}
                        {deposit.fromBazar && ", paid for bazar"}
                      </span>
                    </span>
                    <span className="font-bold tabular-nums">{formatTaka(deposit.amountPaisa)}</span>
                    {isManager && !deposit.fromBazar && (
                      <DepositDialog {...form} deposit={deposit} className={textLink} />
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section aria-labelledby="bills-title" className="rise card min-w-0 bg-surface p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="bills-title" className="text-2xl font-bold">
                Shared bills
              </h2>
              <p className="font-semibold text-muted">{formatTaka(sum(bills))} in total</p>
            </div>
            {isManager && <BillDialog {...form} className={button.primary} />}
          </div>
          {bills.length === 0 ? (
            <p className="text-muted">
              Rent, Wi-Fi, gas, electricity and the cook&apos;s salary go here. They never change the meal rate.
            </p>
          ) : (
            <ul className="space-y-3">
              {bills.map((bill) => {
                const mine = bill.shares.find((s) => s.membershipId === myId);
                return (
                  <li key={bill.id} className="flex items-center gap-3 rounded-control bg-lemon p-3">
                    <BillArt name={bill.kind} className="size-11" />
                    <div className="min-w-0 flex-1 leading-snug">
                      <p className="font-bold break-words">
                        {bill.name ?? BILLS[bill.kind]}{" "}
                        <span className="text-sm font-normal text-muted">{short(bill.date)}</span>
                      </p>
                      <p className="text-sm">
                        {mine ? `Your share ${formatTaka(mine.amountPaisa)}` : "Not shared with you"}, split by{" "}
                        {bill.shares.length}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-xl leading-tight font-bold tabular-nums">
                        {formatTaka(bill.amountPaisa)}
                      </p>
                      {isManager && <BillDialog {...form} bill={bill} className={textLink} />}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      <p className="text-center text-muted">Who owes what comes to this page next.</p>
    </div>
  );
}
