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
import { lastDayOf } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { balanceText, signed } from "./balance-words";
import { Balances, MoneyGoes } from "./balances";
import type { Hisab } from "./hisab";
import { BillDialog, DepositDialog, FixedBillsDialog, RentDialog } from "./hisab-dialogs";
import { BILLS } from "./kinds";
import { MoneySettings } from "./money-settings";
import type { RateChange } from "./rate-change";
import { RateChangeCard } from "./rate-change-card";
import type { MoneyMonth, Person } from "./service";

type Props = { money: MoneyMonth; hisab: Hisab; rateChange: { change: RateChange; previous: string } | null };

export async function HisabPage({ money, hisab, rateChange }: Props) {
  const t = await getT();
  const short = (date: string) => t.date(date, { day: "numeric", month: "short" });
  const who = (person?: Person) => (person?.isYou ? t("You") : (person?.name ?? ""));
  const { month, today, people, deposits, bills, fixedBills, rents, myId, isManager } = money;
  const { you } = hisab;
  const thisMonth = today.slice(0, 7);
  const soFar = month === thisMonth;
  const monthName = t.date(`${month}-01`, { month: "long" });
  const form = { people, today, startDate: month === thisMonth ? today : lastDayOf(month) };
  const mine = balanceText(you, t);
  const showDeposits = money.usesDeposits || deposits.length > 0;
  const given = [...hisab.people].sort((a, b) => b.depositPaisa - a.depositPaisa);
  const most = given[0].depositPaisa || 1;

  const big = mine.amount ?? t.taka(0);
  return (
    <div className="space-y-6">
      <AutoRefresh />
      <Hero id="hisab-doodles" art={<WalletArt className="mx-auto size-44 sm:mt-4 sm:size-72" />}>
        <h1 className="text-2xl font-bold">
          {t(soFar ? "{balance} in {month} so far" : "{balance} in {month}", { balance: mine.words, month: monthName })}
        </h1>
        <p className={`mt-2 font-display font-extrabold sm:text-7xl ${big.length > 7 ? "text-[2.75rem]" : "text-6xl"}`}>
          <RollingNumber text={big} />
        </p>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
          {[
            ...(money.usesBills
              ? [
                  [t("Rent"), t.taka(you.rentPaisa)],
                  [t("Bills"), t.taka(you.billPaisa)],
                ]
              : []),
            [t(you.meals === 1 ? "Your {count} meal" : "Your {count} meals", { count: you.meals }), t.taka(you.mealPaisa)],
            [t("Already paid"), signed(-you.paidPaisa, t)],
            [t("Meal rate"), t.taka(hisab.ratePaisa ?? 0)],
          ].map(([name, amount]) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="font-display text-2xl leading-tight font-bold">{amount}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href={`/hisab/report?month=${month}`} className={button.primary}>
            {t("Month report")}
          </Link>
          <Link href={`/hisab/wrapped?month=${month}`} className={button.quiet}>
            {t("Mess Wrapped")}
          </Link>
        </div>
      </Hero>

      <section aria-labelledby="balances-title" className="rise card bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="balances-title" className="text-2xl font-bold">
            {t("Who pays what, {date}", { date: t.date(`${month}-01`, { month: "long", year: "numeric" }) })}
          </h2>
          <MonthNav path="/hisab" month={month} firstMonth={money.firstMonth} thisMonth={thisMonth} />
        </div>
        <p className="mt-1 mb-4 text-muted">
          <strong className="text-ink">
            {t("Meal rate {amount}", { amount: t.taka(hisab.ratePaisa ?? 0) })}
          </strong>
          :{" "}
          {t(hisab.meals === 1 ? "{amount} bazar shared by {count} meal." : "{amount} bazar shared by {count} meals.", {
            amount: t.taka(hisab.bazarPaisa),
            count: hisab.meals,
          })}{" "}
          {t("Tap Meals to see how it's worked out.")}
        </p>
        {hisab.unsharedPaisa > 0 && (
          <p className="mb-4 rounded-control bg-lemon p-3 font-bold">
            {t("Nobody has eaten in {month}, so the bazar can't be shared yet.", { month: monthName })}
          </p>
        )}
        <Balances hisab={hisab} money={money} />
      </section>

      {rateChange && <RateChangeCard change={rateChange.change} month={month} previous={rateChange.previous} soFar={soFar} />}

      <MoneyGoes hisab={hisab} />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {money.usesBills && (
          <>
            <section aria-labelledby="rent-title" className="rise card min-w-0 bg-surface p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="rent-title" className="text-2xl font-bold">
                    {t("Rent")}
                  </h2>
                  <p className="font-semibold text-muted">{t("{amount} in total", { amount: t.taka(hisab.rentPaisa) })}</p>
                </div>
                <RentDialog month={month} people={people} rents={rents} isManager={isManager} className={button.primary} />
              </div>
              {rents.length === 0 ? (
                <p className="text-muted">
                  {t("Write each person's rent once. It is added to what they pay every month, next to food and bills.")}
                </p>
              ) : (
                <ul className="divide-y-2 divide-line">
                  {hisab.people.map((person) => (
                    <li key={person.id} className="flex min-h-14 items-center gap-3 py-1.5">
                      <Avatar name={person.name} image={person.image} className="size-10 text-lg" />
                      <span className="min-w-0 flex-1 truncate font-bold">{who(person)}</span>
                      <span className={person.rentPaisa ? "font-bold tabular-nums" : "text-muted"}>
                        {person.rentPaisa ? t.taka(person.rentPaisa) : t("Not set")}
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
                    {t("Shared bills")}
                  </h2>
                  <p className="font-semibold text-muted">{t("{amount} in total", { amount: t.taka(hisab.billPaisa) })}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isManager && <FixedBillsDialog month={month} fixedBills={fixedBills} className={button.quiet} />}
                  <BillDialog {...form} fixedBills={fixedBills} className={button.primary} />
                </div>
              </div>
              <p className="mb-4 text-muted">
                {t("Electricity, Wi-Fi and so on. Everyone pays their share, and whoever paid the bill gets all of it taken off what they pay.")}
              </p>
              {bills.length === 0 ? (
                <p className="font-semibold">{t("No bills yet this month.")}</p>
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
                            {bill.name ?? t(BILLS[bill.kind])}{" "}
                            <span className="text-sm font-normal text-muted">
                              {bill.fixed ? t("fixed every month") : short(bill.date)}
                            </span>
                          </p>
                          <p className="text-sm">
                            {share
                              ? t("Your share {amount}", { amount: t.taka(share.amountPaisa) })
                              : t("Not shared with you")}
                            , {t("split by {count}", { count: bill.shares.length })}
                          </p>
                          <p className="text-sm break-words text-muted">
                            {payer ? (payer.isYou ? t("You paid it") : t("{name} paid it", { name: payer.name })) : t("No member has paid it yet")}
                            {bill.addedBy && bill.addedBy !== payer?.name && `, ${t("added by {name}", { name: bill.addedBy })}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-xl leading-tight font-bold tabular-nums">
                            {t.taka(bill.amountPaisa)}
                          </p>
                          {bill.canEdit && <BillDialog {...form} bill={bill} fixedBills={fixedBills} className={textLink} />}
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
                  {t("Deposits")}
                </h2>
                <p className="font-semibold text-muted">{t("{amount} in total", { amount: t.taka(hisab.depositPaisa) })}</p>
              </div>
              <DepositDialog {...form} className={button.primary} />
            </div>
            <p className="mb-4 text-muted">
              {t("Money each person puts into the mess fund before it is spent.")}
            </p>
            <ul className="space-y-3">
              {given.map((person, i) => (
                <li key={person.id} className="flex items-center gap-3">
                  <Avatar name={person.name} image={person.image} className="size-11 text-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-bold">{who(person)}</span>
                      <span className="font-display text-lg leading-tight font-bold tabular-nums">
                        {t.taka(person.depositPaisa)}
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
                <h3 className="mt-6 text-xl font-bold">{t("Every deposit")}</h3>
                <ul className="divide-y-2 divide-line">
                  {deposits.map((deposit) => {
                    const giver = people.find((p) => p.id === deposit.membershipId);
                    return (
                      <li key={deposit.id} className="flex min-h-13 items-center gap-3 py-1.5">
                        <span className="min-w-0 flex-1 leading-snug">
                          <span className="font-bold break-words">{who(giver)}</span>{" "}
                          <span className="text-muted">
                            {short(deposit.date)}
                            {deposit.addedBy !== giver?.name && `, ${t("added by {name}", { name: deposit.addedBy ?? "" })}`}
                          </span>
                        </span>
                        <span className="font-bold tabular-nums">{t.taka(deposit.amountPaisa)}</span>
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
