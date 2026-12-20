import type { CSSProperties } from "react";
import { Avatar } from "@/features/profile/avatar";
import type { T } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import type { Hisab, PersonHisab } from "./hisab";
import { BILLS } from "./kinds";

/** "You need to pay ৳120", "Gets back ৳50" or "Settled", in parts. */
export function balanceText({ balancePaisa, isYou }: PersonHisab, t: T) {
  if (balancePaisa === 0) return { words: t(isYou ? "You're settled" : "Settled"), amount: null };
  const pays = balancePaisa < 0;
  const words = t(pays ? (isYou ? "You need to pay" : "Needs to pay") : isYou ? "You get back" : "Gets back");
  return { words, amount: t.taka(Math.abs(balancePaisa)) };
}

/** Everyone's balance. Each opens to show how it was worked out. */
export async function Balances({ hisab }: { hisab: Hisab }) {
  const t = await getT();
  // Whoever pays the most comes first.
  const people = [...hisab.people].sort((a, b) => a.balancePaisa - b.balancePaisa);
  // The rate shown is rounded, but the shares are exact.
  const exact = hisab.meals > 0 && hisab.bazarPaisa % hisab.meals === 0;
  const amount = t.taka(hisab.ratePaisa ?? 0);
  const rate = exact ? amount : t("about {amount}", { amount });
  const billName = ({ name, kind }: PersonHisab["bills"][number]) => name ?? t(BILLS[kind]);
  return (
    <ul className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
      {people.map((person, i) => {
        const { words, amount } = balanceText(person, t);
        const tint = person.balancePaisa < 0 ? "bg-peach" : person.balancePaisa > 0 ? "bg-leaf" : "bg-raised";
        return (
          <li key={person.id} className="rise min-w-0" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
            <details className={`group rounded-control ${tint}`}>
              <summary className="flex min-h-18 cursor-pointer list-none items-center gap-3 rounded-control px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                <Avatar name={person.name} image={person.image} />
                {/* The amount sits under the name on phones, so long names stay readable. */}
                <span className="min-w-0 flex-1 leading-snug sm:flex sm:items-center sm:justify-between sm:gap-3">
                  <span className="block min-w-0">
                    <span className="block font-bold break-words">{person.isYou ? t("You") : person.name}</span>
                    <span className="hidden text-sm sm:block">{words}</span>
                  </span>
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm whitespace-nowrap sm:hidden">{words}</span>
                    {amount && <span className="font-display text-xl font-extrabold tabular-nums sm:text-2xl">{amount}</span>}
                  </span>
                </span>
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
              <dl className="space-y-1.5 px-4 pb-4 tabular-nums">
                {person.rentPaisa > 0 && <Line name={t("Rent")} amount={t.taka(person.rentPaisa)} />}
                <Line
                  name={`${t("Food")}, ${t(person.meals === 1 ? "{count} meal" : "{count} meals", { count: person.meals })}${hisab.ratePaisa === null ? "" : ` ${t("at {rate}", { rate })}`}`}
                  amount={t.taka(person.mealPaisa)}
                />
                {person.bills.map((bill) => (
                  <Line key={bill.id} name={t("{bill}, share", { bill: billName(bill) })} amount={t.taka(bill.amountPaisa)} />
                ))}
                {person.billsPaid.map((bill) => (
                  <Line key={bill.id} name={t("Paid {bill} for everyone", { bill: billName(bill) })} amount={`− ${t.taka(bill.amountPaisa)}`} />
                ))}
                {person.bazarPaidPaisa > 0 && (
                  <Line name={t("Paid for bazar")} amount={`− ${t.taka(person.bazarPaidPaisa)}`} />
                )}
                {person.depositPaisa > 0 && <Line name={t("Deposits")} amount={`− ${t.taka(person.depositPaisa)}`} />}
                <div className="flex justify-between gap-3 border-t-2 border-ink/15 pt-1.5 font-bold">
                  <dt>{words}</dt>
                  <dd>{amount ?? t.taka(0)}</dd>
                </div>
              </dl>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

function Line({ name, amount }: { name: string; amount: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{name}</dt>
      <dd className="font-bold whitespace-nowrap">{amount}</dd>
    </div>
  );
}
