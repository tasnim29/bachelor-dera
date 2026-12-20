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
import { BillDialog, DepositDialog } from "./hisab-dialogs";
import { BILLS } from "./kinds";
import type { MoneyMonth, Person } from "./service";

const short = (date: string) => formatDate(date, { day: "numeric", month: "short" });
const who = (person?: Person) => (person?.isYou ? "You" : `@${person?.username}`);

export function HisabPage({ money, hisab }: { money: MoneyMonth; hisab: Hisab }) {
  const { month, today, people, deposits, bills, myId } = money;
  const thisMonth = today.slice(0, 7);
  const soFar = month === thisMonth ? " so far" : "";
  const monthName = formatDate(`${month}-01`, { month: "long" });
  const form = { people, today, startDate: month === thisMonth ? today : lastDayOf(month) };
  const mine = balanceText(hisab.you);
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
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
          {[
            ["Meal rate", formatTaka(hisab.ratePaisa ?? 0)],
            [hisab.inHandPaisa < 0 ? "Mess money short by" : "Mess money left", formatTaka(Math.abs(hisab.inHandPaisa))],
          ].map(([name, amount]) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="font-display text-2xl font-bold">{amount}</dd>
            </div>
          ))}
        </dl>
      </Hero>

      <section aria-labelledby="balances-title" className="rise card bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="balances-title" className="text-2xl font-bold">
            Who owes what, {formatDate(`${month}-01`, { month: "long", year: "numeric" })}
          </h2>
          <MonthNav path="/hisab" month={month} firstMonth={money.firstMonth} thisMonth={thisMonth} />
        </div>
        <p className="mt-1 mb-4 text-muted">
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
          <ul className="space-y-3">
            {given.map((person, i) => (
              <li key={person.id} className="flex items-center gap-3">
                <Avatar username={person.username} image={person.image} className="size-11 text-lg" />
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
                          {deposit.fromBazar
                            ? ", paid for bazar"
                            : deposit.addedBy !== giver?.username && `, added by @${deposit.addedBy}`}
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
          {bills.length === 0 ? (
            <p className="text-muted">
              Rent, Wi-Fi, gas, electricity and the cook&apos;s salary go here. They never change the meal rate.
            </p>
          ) : (
            <ul className="space-y-3">
              {bills.map((bill) => {
                const share = bill.shares.find((s) => s.membershipId === myId);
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
                      <p className="text-sm break-words text-muted">Added by @{bill.addedBy}</p>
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
      </div>
    </div>
  );
}
