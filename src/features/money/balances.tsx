import type { CSSProperties, ReactNode } from "react";
import { Avatar } from "@/features/profile/avatar";
import type { T } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import type { Hisab, PersonHisab } from "./hisab";
import { BILLS } from "./kinds";
import type { MoneyMonth } from "./service";

/** "You need to pay ৳120", "Gets back ৳50" or "Settled", in parts. */
export function balanceText({ balancePaisa, isYou }: PersonHisab, t: T) {
  if (balancePaisa === 0) return { words: t(isYou ? "You're settled" : "Settled"), amount: null };
  const pays = balancePaisa < 0;
  const words = t(pays ? (isYou ? "You need to pay" : "Needs to pay") : isYou ? "You get back" : "Gets back");
  return { words, amount: t.taka(Math.abs(balancePaisa)) };
}

/** An amount with a clear minus when it comes off what someone pays. */
export const signed = (paisa: number, t: T) => `${paisa < 0 ? "− " : ""}${t.taka(Math.abs(paisa))}`;

/** What the money everyone pays is for. The amounts add up to `toCollectPaisa`. */
export const moneyGoes = (hisab: Hisab, t: T) =>
  [
    { title: t("House rent"), paisa: hisab.rentPaisa },
    { title: t("Bazar taken on credit, such as from a shop"), paisa: hisab.unpaidBazarPaisa - hisab.unsharedPaisa },
    { title: t("Bills"), paisa: hisab.unpaidBillPaisa },
    { title: t("Members who get money back"), paisa: hisab.toReturnPaisa },
    { title: t("Less deposits"), paisa: -hisab.depositPaisa },
  ].filter(({ paisa }) => paisa !== 0);

type Props = { hisab: Hisab; money: MoneyMonth };

/** Everyone's month the way a khata shows it: rent, bills and meals, and what that makes. */
export async function Balances({ hisab, money }: Props) {
  const t = await getT();
  // Whoever pays the most comes first.
  const people = [...hisab.people].sort((a, b) => a.balancePaisa - b.balancePaisa);
  // The rate shown is rounded, but the shares are exact.
  const exact = hisab.meals > 0 && hisab.bazarPaisa % hisab.meals === 0;
  const amount = t.taka(hisab.ratePaisa ?? 0);
  const rate = exact ? amount : t("about {amount}", { amount });
  const billName = ({ name, kind }: PersonHisab["bills"][number]) => name ?? t(BILLS[kind]);
  const day = (date: string) => t.date(date, { day: "numeric", month: "short" });

  return (
    <ul className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
      {people.map((person, i) => {
        const { words, amount } = balanceText(person, t);
        const tint = person.balancePaisa < 0 ? "bg-peach" : person.balancePaisa > 0 ? "bg-leaf" : "bg-raised";
        const bazar = money.trips.filter((trip) => trip.paidFrom === "shopper" && trip.shopperId === person.id).reverse();
        return (
          <li
            key={person.id}
            className={`rise min-w-0 rounded-control p-3 ${tint}`}
            style={{ "--i": Math.min(i, 8) } as CSSProperties}
          >
            <div className="flex items-center gap-3">
              <Avatar name={person.name} image={person.image} />
              <p className="min-w-0 flex-1 leading-snug">
                <span className="block font-bold break-words">{person.isYou ? t("You") : person.name}</span>
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm">{words}</span>
                  {amount && <span className="font-display text-2xl leading-tight font-extrabold tabular-nums">{amount}</span>}
                </span>
              </p>
            </div>
            <div className="mt-2 divide-y divide-ink/10 border-t-2 border-ink/15 tabular-nums">
              {money.usesBills && (
                <>
                  <Line name={t("Rent")} amount={person.rentPaisa ? t.taka(person.rentPaisa) : t("No rent")} />
                  <More name={t("Bills")} amount={t.taka(person.billPaisa)}>
                    {person.bills.map((bill) => (
                      <Small key={bill.id} name={billName(bill)} amount={t.taka(bill.amountPaisa)} />
                    ))}
                  </More>
                </>
              )}
              <More name={t("Meals")} amount={signed(person.mealDuePaisa, t)}>
                <Small
                  name={`${t(person.meals === 1 ? "{count} meal" : "{count} meals", { count: person.meals })}${hisab.ratePaisa === null ? "" : ` ${t("at {rate}", { rate })}`}`}
                  amount={t.taka(person.mealPaisa)}
                />
                {bazar.map((trip) => (
                  <Small key={trip.id} name={t("Own bazar, {date}", { date: day(trip.date) })} amount={signed(-trip.totalPaisa, t)} />
                ))}
              </More>
              {person.billsPaid.map((bill) => (
                <Line key={bill.id} name={t("Paid {bill} for everyone", { bill: billName(bill) })} amount={signed(-bill.amountPaisa, t)} />
              ))}
              {person.depositPaisa > 0 && <Line name={t("Deposits")} amount={signed(-person.depositPaisa, t)} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Line({ name, amount }: { name: string; amount: string }) {
  return (
    <p className="flex min-h-11 items-center justify-between gap-3 pr-7">
      <span className="min-w-0 break-words">{name}</span>
      <span className="font-bold whitespace-nowrap">{amount}</span>
    </p>
  );
}

/** A line that opens to show what is in it. */
function More({ name, amount, children }: { name: string; amount: string; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-control [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">{name}</span>
        <span className="font-bold whitespace-nowrap">{amount}</span>
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          className="size-5 shrink-0 transition-transform duration-300 ease-spring group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 8 5 5 5-5" />
        </svg>
      </summary>
      <div className="space-y-1 pr-7 pb-3 pl-3 text-sm">{children}</div>
    </details>
  );
}

function Small({ name, amount }: { name: string; amount: string }) {
  return (
    <p className="flex justify-between gap-3">
      <span className="min-w-0 break-words">{name}</span>
      <span className="whitespace-nowrap">{amount}</span>
    </p>
  );
}

/** Where everyone's payments go. Left out when nobody needs to pay. */
export async function MoneyGoes({ hisab }: { hisab: Hisab }) {
  const t = await getT();
  if (hisab.toCollectPaisa === 0) return null;
  return (
    <section aria-labelledby="goes-title" className="rise card bg-surface p-4 sm:p-6">
      <h2 id="goes-title" className="text-2xl font-bold">
        {t("Where the money goes")}
      </h2>
      <div className="mt-2 divide-y-2 divide-line tabular-nums">
        {moneyGoes(hisab, t).map(({ title, paisa }) => (
          <p key={title} className="flex min-h-11 items-center justify-between gap-3 py-1.5">
            <span className="min-w-0">{title}</span>
            <span className="font-bold whitespace-nowrap">{signed(paisa, t)}</span>
          </p>
        ))}
        <p className="flex items-center justify-between gap-3 pt-3 font-bold">
          <span className="min-w-0">{t("Everyone pays together")}</span>
          <span className="font-display text-2xl leading-tight whitespace-nowrap">{t.taka(hisab.toCollectPaisa)}</span>
        </p>
      </div>
    </section>
  );
}
