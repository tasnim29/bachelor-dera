// The hisab: who pays what. Pure, so it can be tested fully and shared with the mobile app.
import type { MonthMeals } from "@/features/meals/service";
import { mealRate, type BillKind } from "./kinds";
import type { MoneyMonth } from "./service";

/**
 * Splits an amount in proportion to whole-number weights, in whole taka that add up exactly.
 * Taka left over from rounding go to the shares that lost the most, then to whoever is first.
 * If the amount itself has paisa, they go to one person.
 */
export function splitByWeight(paisa: number, weights: number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total === 0) return weights.map(() => 0);
  const taka = Math.floor(paisa / 100);
  const shares = weights.map((weight) => Math.floor((taka * weight) / total) * 100);
  const lost = weights.map((weight) => (taka * weight) % total);
  const left = taka - shares.reduce((a, b) => a + b, 0) / 100;
  const order = weights
    .map((_, i) => i)
    .filter((i) => weights[i] > 0)
    .sort((a, b) => lost[b] - lost[a] || a - b);
  for (const i of order.slice(0, left)) shares[i] += 100;
  shares[order[left]] += paisa % 100;
  return shares;
}

/** Equal shares of a bill, in whole taka. */
export const splitBill = (paisa: number, people: number) => splitByWeight(paisa, Array<number>(people).fill(1));

/** `name` is only set when someone wrote one. */
type Part = { id: string; kind: BillKind; name: string | null; amountPaisa: number };
export type PersonHisab = {
  id: string;
  name: string;
  image: string | null;
  isYou: boolean;
  meals: number;
  rentPaisa: number;
  mealPaisa: number;
  billPaisa: number;
  /** Their share of each bill. */
  bills: Part[];
  /** Rent, food and bills together. */
  costPaisa: number;
  depositPaisa: number;
  /** Bazar from their own pocket. */
  bazarPaidPaisa: number;
  /** Food less their own bazar. Below zero when they spent more on bazar than they ate. */
  mealDuePaisa: number;
  /** Whole bills they paid for everyone. */
  billsPaid: Part[];
  /** Everything they have already put in. */
  paidPaisa: number;
  /** Paid minus cost. Above zero they get money back, below zero they still need to pay. */
  balancePaisa: number;
};
export type Hisab = {
  /** Null until there are meals. */
  ratePaisa: number | null;
  meals: number;
  bazarPaisa: number;
  rentPaisa: number;
  billPaisa: number;
  depositPaisa: number;
  paidPaisa: number;
  /** What no member has paid yet: bazar (such as the store's bill) and bills. */
  unpaidBazarPaisa: number;
  unpaidBillPaisa: number;
  /** What everyone who needs to pay gives together, and what goes back to the others. */
  toCollectPaisa: number;
  toReturnPaisa: number;
  /** Deposits left after everything, or below zero for what the mess still has to pay others. */
  inHandPaisa: number;
  /** Bazar that nobody can be charged for, because no meals were eaten. */
  unsharedPaisa: number;
  people: PersonHisab[];
  you: PersonHisab;
};

const add = (amounts: number[]) => amounts.reduce((a, b) => a + b, 0);

/** Works out one month. `money` and `meals` must be the same month of the same mess. */
export function workOutHisab(money: MoneyMonth, meals: Pick<MonthMeals, "people">): Hisab {
  const eaten = new Map(meals.people.map((p) => [p.id, p.total]));
  const counts = money.people.map((p) => eaten.get(p.id) ?? 0);
  const mealShares = splitByWeight(money.bazarPaisa, counts);

  const people = money.people.map((person, i): PersonHisab => {
    const rentPaisa = money.rents.find((r) => r.membershipId === person.id)?.amountPaisa ?? 0;
    const bills = money.bills.flatMap((bill) =>
      bill.shares
        .filter((s) => s.membershipId === person.id)
        .map((s) => ({ id: bill.id, kind: bill.kind, name: bill.name, amountPaisa: s.amountPaisa })),
    );
    const billsPaid = money.bills
      .filter((bill) => bill.paidBy === person.id)
      .map((bill) => ({ id: bill.id, kind: bill.kind, name: bill.name, amountPaisa: bill.amountPaisa }));
    const billPaisa = add(bills.map((b) => b.amountPaisa));
    const depositPaisa = add(
      money.deposits.filter((d) => d.membershipId === person.id).map((d) => d.amountPaisa),
    );
    const bazarPaidPaisa = add(
      money.trips.filter((t) => t.paidFrom === "shopper" && t.shopperId === person.id).map((t) => t.totalPaisa),
    );
    const costPaisa = rentPaisa + mealShares[i] + billPaisa;
    const paidPaisa = depositPaisa + bazarPaidPaisa + add(billsPaid.map((b) => b.amountPaisa));
    return {
      ...person,
      meals: counts[i],
      rentPaisa,
      mealPaisa: mealShares[i],
      billPaisa,
      bills,
      costPaisa,
      depositPaisa,
      bazarPaidPaisa,
      mealDuePaisa: mealShares[i] - bazarPaidPaisa,
      billsPaid,
      paidPaisa,
      balancePaisa: paidPaisa - costPaisa,
    };
  });

  const total = (pick: (p: PersonHisab) => number) => add(people.map(pick));
  const rentPaisa = total((p) => p.rentPaisa);
  const billPaisa = total((p) => p.billPaisa);
  const paidPaisa = total((p) => p.paidPaisa);
  return {
    ratePaisa: mealRate(money.bazarPaisa, add(counts)),
    meals: add(counts),
    bazarPaisa: money.bazarPaisa,
    rentPaisa,
    billPaisa,
    depositPaisa: total((p) => p.depositPaisa),
    paidPaisa,
    unpaidBazarPaisa: money.bazarPaisa - total((p) => p.bazarPaidPaisa),
    unpaidBillPaisa: billPaisa - total((p) => add(p.billsPaid.map((b) => b.amountPaisa))),
    toCollectPaisa: total((p) => Math.max(0, -p.balancePaisa)),
    toReturnPaisa: total((p) => Math.max(0, p.balancePaisa)),
    inHandPaisa: paidPaisa - rentPaisa - money.bazarPaisa - billPaisa,
    unsharedPaisa: money.bazarPaisa - add(mealShares),
    people,
    you: people.find((p) => p.isYou)!,
  };
}
