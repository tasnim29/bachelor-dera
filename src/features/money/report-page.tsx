import Link from "next/link";
import type { ReactNode } from "react";
import { textLink } from "@/components/ui/button";
import { MonthNav } from "@/components/ui/month-nav";
import { lastDayOf } from "@/lib/dates";
import type { T } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { moneyGoes, signed } from "./balance-words";
import type { Hisab, PersonHisab } from "./hisab";
import { BILLS, CATEGORIES } from "./kinds";
import { PrintButton } from "./print-button";
import type { MoneyMonth } from "./service";

type Props = { messName: string; money: MoneyMonth; hisab: Hisab };

/** One month on paper: meals, the meal rate, bills, and who pays or gets money. Prints on A4. */
export async function ReportPage({ messName, money, hisab }: Props) {
  const t = await getT();
  const { month, today, people } = money;
  const thisMonth = today.slice(0, 7);
  const last = lastDayOf(month);
  const until = month === thisMonth && today < last ? today : last;
  const name = (id: string) => people.find((p) => p.id === id)?.name;
  const food = hisab.bazarPaisa - hisab.unsharedPaisa;
  const pays = hisab.people.filter((p) => p.balancePaisa < 0);
  const gets = hisab.people.filter((p) => p.balancePaisa > 0);
  const bazarPaid = hisab.bazarPaisa - hisab.unpaidBazarPaisa;
  // Whole bills paid for everyone, and deposits. Their own bazar is already in the meal amount.
  const otherPaid = hisab.paidPaisa - bazarPaid;

  return (
    <div className="space-y-5 print:space-y-0">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 print:hidden">
        <div className="flex flex-wrap gap-x-5">
          <Link href={`/hisab?month=${month}`} className={textLink}>
            {t("Back to hisab")}
          </Link>
          <MonthNav path="/hisab/report" month={month} firstMonth={money.firstMonth} thisMonth={thisMonth} />
        </div>
        <PrintButton />
      </div>

      <article className="card space-y-8 bg-surface p-4 sm:p-10 print:space-y-6 print:rounded-none print:p-0 print:shadow-none">
        <header className="border-b-2 border-ink pb-4">
          <p className="text-xl font-bold break-words">{messName}</p>
          <h1 className="text-4xl leading-tight font-extrabold">
            {t("Hisab for {date}", { date: t.date(`${month}-01`, { month: "long", year: "numeric" }) })}
          </h1>
          <p className="text-muted">
            {until === last
              ? t("1 to {date}", { date: t.date(last, { day: "numeric", month: "long" }) })
              : t("So far, up to {date}. The numbers will change until the month ends.", {
                  date: t.date(until, { day: "numeric", month: "long" }),
                })}
          </p>
        </header>

        <Part title={t("Meal rate")}>
          <p className="text-lg">
            {hisab.ratePaisa === null ? (
              t("No meals yet, so there is no meal rate.")
            ) : (
              <>
                {t(hisab.meals === 1 ? "{amount} bazar ÷ {count} meal" : "{amount} bazar ÷ {count} meals", {
                  amount: t.taka(hisab.bazarPaisa),
                  count: hisab.meals,
                })}{" "}
                ={" "}
                <strong className="font-display text-2xl">
                  {t("{amount} a meal", { amount: t.taka(hisab.ratePaisa) })}
                </strong>
              </>
            )}
          </p>
          {hisab.unsharedPaisa > 0 && (
            <p className="font-bold">
              {t("{amount} of bazar isn't shared yet, because nobody has eaten.", { amount: t.taka(hisab.unsharedPaisa) })}
            </p>
          )}
        </Part>

        <Part title={t("Meals and bazar")}>
          <Table head={[t("Name"), t("Meals"), t("Meal cost"), t("Own bazar"), t("Left to pay")]}>
            {hisab.people.map((p) => (
              <tr key={p.id}>
                <Name>{p.name}</Name>
                <Cell>{t.number(p.meals)}</Cell>
                <Cell>{t.taka(p.mealPaisa)}</Cell>
                <Cell>{signed(-p.bazarPaidPaisa, t)}</Cell>
                <Cell strong>{signed(p.mealDuePaisa, t)}</Cell>
              </tr>
            ))}
            <tr className="border-t-2 border-ink font-bold">
              <Name>{t("Total")}</Name>
              <Cell>{t.number(hisab.meals)}</Cell>
              <Cell>{t.taka(food)}</Cell>
              <Cell>{signed(-bazarPaid, t)}</Cell>
              <Cell>{signed(food - bazarPaid, t)}</Cell>
            </tr>
          </Table>
          <p className="text-sm text-muted">
            {t("Meal cost is meals times the meal rate. A minus under Left to pay means they spent more on bazar than they ate.")}
          </p>
        </Part>

        {(money.usesBills || otherPaid > 0) && (
          <Part title={t("Everyone's hisab")}>
            <Table
              head={[
                t("Name"),
                ...(money.usesBills ? [t("Rent"), t("Bills")] : []),
                t("Meals"),
                ...(otherPaid > 0 ? [t("Already paid")] : []),
                t("Result"),
              ]}
            >
              {hisab.people.map((p) => (
                <tr key={p.id}>
                  <Name>{p.name}</Name>
                  {money.usesBills && (
                    <>
                      <Cell>{t.taka(p.rentPaisa)}</Cell>
                      <Cell>{t.taka(p.billPaisa)}</Cell>
                    </>
                  )}
                  <Cell>{signed(p.mealDuePaisa, t)}</Cell>
                  {otherPaid > 0 && <Cell>{signed(p.bazarPaidPaisa - p.paidPaisa, t)}</Cell>}
                  <Cell strong>{result(p, t)}</Cell>
                </tr>
              ))}
              <tr className="border-t-2 border-ink font-bold">
                <Name>{t("Total")}</Name>
                {money.usesBills && (
                  <>
                    <Cell>{t.taka(hisab.rentPaisa)}</Cell>
                    <Cell>{t.taka(hisab.billPaisa)}</Cell>
                  </>
                )}
                <Cell>{signed(food - bazarPaid, t)}</Cell>
                {otherPaid > 0 && <Cell>{signed(-otherPaid, t)}</Cell>}
                <Cell />
              </tr>
            </Table>
            {otherPaid > 0 && (
              <p className="text-sm text-muted">
                {money.usesBills && `${t("Already paid is whole bills they paid for everyone.")} `}
                {hisab.depositPaisa > 0 && t("It includes their deposits.")}
              </p>
            )}
          </Part>
        )}

        <div className="grid gap-8 sm:grid-cols-2 print:grid-cols-2 print:gap-6">
          <Part title={t("Needs to pay")}>
            <People people={pays} none={t("Nobody needs to pay.")} />
          </Part>
          <Part title={t("Gets money back")}>
            <People people={gets} none={t("Nobody gets money back.")} />
          </Part>
        </div>

        {money.usesBills && (
          <Part title={t("Shared bills")}>
            {money.bills.length === 0 ? (
              <p>{t("No shared bills this month.")}</p>
            ) : (
              <Table head={[t("Bill"), t("Amount"), t("Paid by"), t("Shared by"), t("Each share")]}>
                {money.bills.map((bill) => {
                  const shares = bill.shares.map((s) => s.amountPaisa);
                  const least = Math.min(...shares);
                  return (
                    <tr key={bill.id}>
                      <Name>{bill.name ?? t(BILLS[bill.kind])}</Name>
                      <Cell>{t.taka(bill.amountPaisa)}</Cell>
                      <Cell>{bill.paidBy ? name(bill.paidBy) : t("Nobody yet")}</Cell>
                      <td className="min-w-40 px-2 py-2 text-right">
                        {bill.shares.length === people.length
                          ? `${t("Everyone")} (${t.number(people.length)})`
                          : bill.shares.map((s) => name(s.membershipId)).join(", ")}
                      </td>
                      <Cell strong>
                        {least < Math.max(...shares)
                          ? t("about {amount}", { amount: t.taka(least) })
                          : t.taka(least)}
                      </Cell>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Part>
        )}

        <Part title={t("Bazar")}>
          {money.byCategory.length === 0 ? (
            <p>{t("No bazar this month.")}</p>
          ) : (
            <Table head={[t("Category"), t("Spent")]}>
              {money.byCategory.map(({ category, amountPaisa }) => (
                <tr key={category}>
                  <Name>{t(CATEGORIES[category].label)}</Name>
                  <Cell>{t.taka(amountPaisa)}</Cell>
                </tr>
              ))}
            </Table>
          )}
        </Part>

        <Part title={t("Where the money goes")}>
          <Table head={[t("For"), t("Amount")]}>
            {moneyGoes(hisab, t).map(({ title, paisa }) => (
              <tr key={title}>
                <Name>{title}</Name>
                <Cell>{signed(paisa, t)}</Cell>
              </tr>
            ))}
            <tr className="border-t-2 border-ink">
              <Name>{t("Everyone pays together")}</Name>
              <Cell strong>{t.taka(hisab.toCollectPaisa)}</Cell>
            </tr>
          </Table>
        </Part>
      </article>
    </div>
  );
}

function result({ balancePaisa }: PersonHisab, t: T) {
  if (balancePaisa === 0) return t("Settled");
  return t(balancePaisa < 0 ? "Pays {amount}" : "Gets {amount}", { amount: t.taka(Math.abs(balancePaisa)) });
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 space-y-2 print:break-inside-avoid">
      <h2 className="text-2xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** Wide tables scroll inside themselves on phones, with the names kept in view. */
function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full border-collapse tabular-nums print:text-xs">
        <thead>
          <tr className="border-b-2 border-ink">
            {head.map((title, i) => (
              <th
                key={title}
                scope="col"
                className={`py-2 whitespace-nowrap ${i ? "px-2 text-right print:px-1" : "sticky left-0 bg-surface pr-3 text-left"}`}
              >
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

function Name({ children }: { children: ReactNode }) {
  return (
    <th scope="row" className="sticky left-0 max-w-40 bg-surface py-2 pr-3 text-left text-sm font-bold break-words sm:max-w-none sm:text-base print:text-xs">
      {children}
    </th>
  );
}

function Cell({ children, strong }: { children?: ReactNode; strong?: boolean }) {
  return <td className={`px-2 py-2 text-right whitespace-nowrap print:px-1 ${strong ? "font-bold" : ""}`}>{children}</td>;
}

async function People({ people, none }: { people: PersonHisab[]; none: string }) {
  const t = await getT();
  if (!people.length) return <p>{none}</p>;
  return (
    <ul className="divide-y divide-line">
      {people.map((p) => (
        <li key={p.id} className="flex items-baseline justify-between gap-3 py-2">
          <span className="min-w-0 font-bold break-words">{p.name}</span>
          <span className="font-display text-xl font-bold tabular-nums">{t.taka(Math.abs(p.balancePaisa))}</span>
        </li>
      ))}
    </ul>
  );
}
