import Link from "next/link";
import type { ReactNode } from "react";
import { textLink } from "@/components/ui/button";
import { MonthNav } from "@/components/ui/month-nav";
import { formatDate, lastDayOf } from "@/lib/dates";
import { formatTaka } from "@/lib/money";
import type { Hisab, PersonHisab } from "./hisab";
import { BILLS, CATEGORIES } from "./kinds";
import { PrintButton } from "./print-button";
import type { MoneyMonth } from "./service";

type Props = { messName: string; money: MoneyMonth; hisab: Hisab };

const meals = (count: number) => `${count} ${count === 1 ? "meal" : "meals"}`;

/** One month on paper: meals, the meal rate, bills, and who pays or gets money. Prints on A4. */
export function ReportPage({ messName, money, hisab }: Props) {
  const { month, today, people } = money;
  const thisMonth = today.slice(0, 7);
  const last = lastDayOf(month);
  const until = month === thisMonth && today < last ? today : last;
  const name = (id: string) => people.find((p) => p.id === id)?.name;
  const food = hisab.bazarPaisa - hisab.unsharedPaisa;
  const pays = hisab.people.filter((p) => p.balancePaisa < 0);
  const gets = hisab.people.filter((p) => p.balancePaisa > 0);

  return (
    <div className="space-y-5 print:space-y-0">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 print:hidden">
        <div className="flex flex-wrap gap-x-5">
          <Link href={`/hisab?month=${month}`} className={textLink}>
            Back to hisab
          </Link>
          <MonthNav path="/hisab/report" month={month} firstMonth={money.firstMonth} thisMonth={thisMonth} />
        </div>
        <PrintButton />
      </div>

      <article className="card space-y-8 bg-surface p-4 sm:p-10 print:space-y-6 print:rounded-none print:p-0 print:shadow-none">
        <header className="border-b-2 border-ink pb-4">
          <p className="text-xl font-bold break-words">{messName}</p>
          <h1 className="text-4xl leading-tight font-extrabold">
            Hisab for {formatDate(`${month}-01`, { month: "long", year: "numeric" })}
          </h1>
          <p className="text-muted">
            {until === last
              ? `1 to ${formatDate(last, { day: "numeric", month: "long" })}`
              : `So far, up to ${formatDate(until, { day: "numeric", month: "long" })}. The numbers will change until the month ends.`}
          </p>
        </header>

        <Part title="Meal rate">
          <p className="text-lg">
            {hisab.ratePaisa === null ? (
              "No meals yet, so there is no meal rate."
            ) : (
              <>
                {formatTaka(hisab.bazarPaisa)} bazar ÷ {meals(hisab.meals)} ={" "}
                <strong className="font-display text-2xl">{formatTaka(hisab.ratePaisa)} a meal</strong>
              </>
            )}
          </p>
          {hisab.unsharedPaisa > 0 && (
            <p className="font-bold">
              {formatTaka(hisab.unsharedPaisa)} of bazar isn&apos;t shared yet, because nobody has eaten.
            </p>
          )}
        </Part>

        <Part title="Everyone's hisab">
          <Table head={["Name", "Meals", "Food", ...(money.usesBills ? ["Rent", "Bills", "Total"] : []), "Already paid", "Result"]}>
            {hisab.people.map((p) => (
              <tr key={p.id}>
                <Name>{p.name}</Name>
                <Cell>{p.meals}</Cell>
                <Cell>{formatTaka(p.mealPaisa)}</Cell>
                {money.usesBills && (
                  <>
                    <Cell>{formatTaka(p.rentPaisa)}</Cell>
                    <Cell>{formatTaka(p.billPaisa)}</Cell>
                    <Cell>{formatTaka(p.costPaisa)}</Cell>
                  </>
                )}
                <Cell>{formatTaka(p.paidPaisa)}</Cell>
                <Cell strong>{result(p)}</Cell>
              </tr>
            ))}
            <tr className="border-t-2 border-ink font-bold">
              <Name>Total</Name>
              <Cell>{hisab.meals}</Cell>
              <Cell>{formatTaka(food)}</Cell>
              {money.usesBills && (
                <>
                  <Cell>{formatTaka(hisab.rentPaisa)}</Cell>
                  <Cell>{formatTaka(hisab.billPaisa)}</Cell>
                  <Cell>{formatTaka(hisab.rentPaisa + food + hisab.billPaisa)}</Cell>
                </>
              )}
              <Cell>{formatTaka(hisab.paidPaisa)}</Cell>
              <Cell />
            </tr>
          </Table>
          <p className="text-sm text-muted">
            Food is meals times the meal rate. Already paid is bazar each person paid from their own pocket
            {money.usesBills && " and whole bills they paid for everyone"}
            {hisab.depositPaisa > 0 && ", plus their deposits"}.
          </p>
        </Part>

        <div className="grid gap-8 sm:grid-cols-2 print:grid-cols-2 print:gap-6">
          <Part title="Needs to pay">
            <People people={pays} none="Nobody needs to pay." />
          </Part>
          <Part title="Gets money back">
            <People people={gets} none="Nobody gets money back." />
          </Part>
        </div>

        {money.usesBills && (
          <Part title="Shared bills">
            {money.bills.length === 0 ? (
              <p>No shared bills this month.</p>
            ) : (
              <Table head={["Bill", "Amount", "Paid by", "Shared by", "Each share"]}>
                {money.bills.map((bill) => {
                  const shares = bill.shares.map((s) => s.amountPaisa);
                  const least = Math.min(...shares);
                  return (
                    <tr key={bill.id}>
                      <Name>{bill.name ?? BILLS[bill.kind]}</Name>
                      <Cell>{formatTaka(bill.amountPaisa)}</Cell>
                      <Cell>{bill.paidBy ? name(bill.paidBy) : "Nobody yet"}</Cell>
                      <td className="min-w-40 px-2 py-2 text-right">
                        {bill.shares.length === people.length
                          ? `Everyone (${people.length})`
                          : bill.shares.map((s) => name(s.membershipId)).join(", ")}
                      </td>
                      <Cell strong>
                        {least < Math.max(...shares) && "about "}
                        {formatTaka(least)}
                      </Cell>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Part>
        )}

        <Part title="Bazar">
          {money.byCategory.length === 0 ? (
            <p>No bazar this month.</p>
          ) : (
            <Table head={["Category", "Spent"]}>
              {money.byCategory.map(({ category, amountPaisa }) => (
                <tr key={category}>
                  <Name>{CATEGORIES[category].label}</Name>
                  <Cell>{formatTaka(amountPaisa)}</Cell>
                </tr>
              ))}
            </Table>
          )}
        </Part>

        <Part title="Still to be paid to others">
          <Table head={["For", "Amount"]}>
            {[
              { title: "Rent", paisa: hisab.rentPaisa },
              { title: "Bazar no member paid for, such as the store's bill", paisa: hisab.unpaidBazarPaisa },
              { title: "Bills no member has paid", paisa: hisab.unpaidBillPaisa },
              { title: "Less deposits", paisa: -hisab.depositPaisa },
            ]
              .filter(({ paisa }) => paisa !== 0)
              .map(({ title, paisa }) => (
                <tr key={title}>
                  <Name>{title}</Name>
                  <Cell>{formatTaka(paisa)}</Cell>
                </tr>
              ))}
            <tr className="border-t-2 border-ink">
              <Name>{hisab.inHandPaisa > 0 ? "Left in the mess fund" : "Total"}</Name>
              <Cell strong>{formatTaka(Math.abs(hisab.inHandPaisa))}</Cell>
            </tr>
          </Table>
        </Part>
      </article>
    </div>
  );
}

function result({ balancePaisa }: PersonHisab) {
  if (balancePaisa === 0) return "Settled";
  return `${balancePaisa < 0 ? "Pays" : "Gets"} ${formatTaka(Math.abs(balancePaisa))}`;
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

function People({ people, none }: { people: PersonHisab[]; none: string }) {
  if (!people.length) return <p>{none}</p>;
  return (
    <ul className="divide-y divide-line">
      {people.map((p) => (
        <li key={p.id} className="flex items-baseline justify-between gap-3 py-2">
          <span className="min-w-0 font-bold break-words">{p.name}</span>
          <span className="font-display text-xl font-bold tabular-nums">{formatTaka(Math.abs(p.balancePaisa))}</span>
        </li>
      ))}
    </ul>
  );
}
