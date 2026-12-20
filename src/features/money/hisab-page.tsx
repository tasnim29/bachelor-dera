import Link from "next/link";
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
import { Balances, balanceText } from "./balances";
import type { Hisab } from "./hisab";
import { BillDialog, DepositDialog, RentDialog } from "./hisab-dialogs";
import { BILLS } from "./kinds";
import { MoneySettings } from "./money-settings";
import type { MoneyMonth, Person } from "./service";

const short = (date: string) => formatDate(date, { day: "numeric", month: "short" });
const who = (person?: Person) => (person?.isYou ? "You" : person?.name);

export function HisabPage({ money, hisab }: { money: MoneyMonth; hisab: Hisab }) {
  const { month, today, people, deposits, bills, rents, myId, isManager } = money;
  const { you } = hisab;
  const thisMonth = today.slice(0, 7);
  const soFar = month === thisMonth ? " so far" : "";
  const monthName = formatDate(`${month}-01`, { month: "long" });
  const form = { people, today, startDate: month === thisMonth ? today : lastDayOf(month) };
  const mine = balanceText(you);
  const showDeposits = money.usesDeposits || deposits.length > 0;
  const given = [...hisab.people].sort((a, b) => b.depositPaisa - a.depositPaisa);
  const most = given[0].depositPaisa || 1;

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <Hero id="hisab-doodles" art={<WalletArt className="mx-auto size-44 sm:mt-4 sm:size-72" />}>
        <h1 className="text-2xl font-bold">
          {mine.words} in {monthName}
          {soFar}
        </h1>
        <p className="mt-2 font-display text-6xl font-extrabold sm:text-7xl">
          <RollingNumber text={mine.amount ?? formatTaka(0)} />
        </p>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
          {[
            ["Meal rate", formatTaka(hisab.ratePaisa ?? 0)],
            [`Your ${you.meals} ${you.meals === 1 ? "meal" : "meals"}`, formatTaka(you.mealPaisa)],
            ...(money.usesBills
              ? [
                  ["Rent", formatTaka(you.rentPaisa)],
                  ["Bills", formatTaka(you.billPaisa)],
                ]
              : []),
            ["Already paid", `${you.paidPaisa ? "− " : ""}${formatTaka(you.paidPaisa)}`],
          ].map(([name, amount]) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="font-display text-2xl leading-tight font-bold">{amount}</dd>
            </div>
          ))}
        </dl>
        <Link href={`/hisab/report?month=${month}`} className={`${button.primary} mt-5`}>
          Month report
        </Link>
      </Hero>

      <section aria-labelledby="balances-title" className="rise card bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="balances-title" className="text-2xl font-bold">
            Who pays what, {formatDate(`${month}-01`, { month: "long", year: "numeric" })}
          </h2>
          <MonthNav path="/hisab" month={month} firstMonth={money.firstMonth} thisMonth={thisMonth} />
        </div>
        <p className="mt-1 mb-4 text-muted">
          <strong className="text-ink">Meal rate {formatTaka(hisab.ratePaisa ?? 0)}</strong>:{" "}
          {formatTaka(hisab.bazarPaisa)} bazar shared by {hisab.meals} {hisab.meals === 1 ? "meal" : "meals"}
          {soFar}. Tap a person to see how it&apos;s worked out.
        </p>
        {hisab.unsharedPaisa > 0 && (
          <p className="mb-4 rounded-control bg-lemon p-3 font-bold">
            Nobody has eaten in {monthName}, so the bazar can&apos;t be shared yet.
          </p>
        )}
        <Balances hisab={hisab} />
      </section>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {money.usesBills && (
          <>
            <section aria-labelledby="rent-title" className="rise card min-w-0 bg-surface p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="rent-title" className="text-2xl font-bold">
                    Rent
                  </h2>
                  <p className="font-semibold text-muted">{formatTaka(hisab.rentPaisa)} in total</p>
                </div>
                <RentDialog month={month} people={people} rents={rents} isManager={isManager} className={button.primary} />
              </div>
              {rents.length === 0 ? (
                <p className="text-muted">
                  Write each person&apos;s rent once. It is added to what they pay every month, next to food and bills.
                </p>
              ) : (
                <ul className="divide-y-2 divide-line">
                  {hisab.people.map((person) => (
                    <li key={person.id} className="flex min-h-14 items-center gap-3 py-1.5">
                      <Avatar name={person.name} image={person.image} className="size-10 text-lg" />
                      <span className="min-w-0 flex-1 truncate font-bold">{who(person)}</span>
                      <span className={person.rentPaisa ? "font-bold tabular-nums" : "text-muted"}>
                        {person.rentPaisa ? formatTaka(person.rentPaisa) : "Not set"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="bills-title" className="rise card min-w-0 bg-surface p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="bills-title" className="text-2xl font-bold">
                    Shared bills
                  </h2>
                  <p className="font-semibold text-muted">{formatTaka(hisab.billPaisa)} in total</p>
                </div>
                <BillDialog {...form} className={button.primary} />
              </div>
              <p className="mb-4 text-muted">
                Electricity, Wi-Fi and so on. Everyone pays their share, and whoever paid the bill gets all of it taken off
                what they pay.
              </p>
              {bills.length === 0 ? (
                <p className="font-semibold">No bills yet this month.</p>
              ) : (
                <ul className="space-y-3">
                  {bills.map((bill) => {
                    const share = bill.shares.find((s) => s.membershipId === myId);
                    const payer = people.find((p) => p.id === bill.paidBy);
                    return (
                      <li key={bill.id} className="flex items-center gap-3 rounded-control bg-lemon p-3">
                        <BillArt name={bill.kind} className="size-11" />
                        <div className="min-w-0 flex-1 leading-snug">
                          <p className="font-bold break-words">
                            {bill.name ?? BILLS[bill.kind]}{" "}
                            <span className="text-sm font-normal text-muted">{short(bill.date)}</span>
                          </p>
                          <p className="text-sm">
                            {share ? `Your share ${formatTaka(share.amountPaisa)}` : "Not shared with you"}, split by{" "}
                            {bill.shares.length}
                          </p>
                          <p className="text-sm break-words text-muted">
                            {payer ? `${who(payer)} paid it` : "No member has paid it yet"}
                            {bill.addedBy !== payer?.name && `, added by ${bill.addedBy}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-xl leading-tight font-bold tabular-nums">
                            {formatTaka(bill.amountPaisa)}
                          </p>
                          {bill.canEdit && <BillDialog {...form} bill={bill} className={textLink} />}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}

        {showDeposits && (
          <section aria-labelledby="deposits-title" className="rise card min-w-0 bg-surface p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="deposits-title" className="text-2xl font-bold">
                  Deposits
                </h2>
                <p className="font-semibold text-muted">{formatTaka(hisab.depositPaisa)} in total</p>
              </div>
              <DepositDialog {...form} className={button.primary} />
            </div>
            <p className="mb-4 text-muted">
              Money each person puts into the mess fund before it is spent.
            </p>
            <ul className="space-y-3">
              {given.map((person, i) => (
                <li key={person.id} className="flex items-center gap-3">
                  <Avatar name={person.name} image={person.image} className="size-11 text-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-bold">{who(person)}</span>
                      <span className="font-display text-lg leading-tight font-bold tabular-nums">
                        {formatTaka(person.depositPaisa)}
                      </span>
                    </p>
                    <span aria-hidden="true" className="mt-1 block h-3 overflow-hidden rounded-full bg-raised">
                      <span
                        className={`fill-x block h-full rounded-full ${person.isYou ? "bg-accent" : "bg-leaf-deep"}`}
                        style={{ "--i": i, scale: `${person.depositPaisa / most} 1` } as CSSProperties}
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
                  {deposits.map((deposit) => {
                    const giver = people.find((p) => p.id === deposit.membershipId);
                    return (
                      <li key={deposit.id} className="flex min-h-13 items-center gap-3 py-1.5">
                        <span className="min-w-0 flex-1 leading-snug">
                          <span className="font-bold break-words">{who(giver)}</span>{" "}
                          <span className="text-muted">
                            {short(deposit.date)}
                            {deposit.addedBy !== giver?.name && `, added by ${deposit.addedBy}`}
                          </span>
                        </span>
                        <span className="font-bold tabular-nums">{formatTaka(deposit.amountPaisa)}</span>
                        {deposit.canEdit && <DepositDialog {...form} deposit={deposit} className={textLink} />}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        )}
      </div>
      {isManager && <MoneySettings settings={{ usesDeposits: money.usesDeposits, usesBills: money.usesBills }} />}
    </div>
  );
}
