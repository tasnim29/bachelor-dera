// The hisab: who owes what. Pure, so it can be tested fully and shared with the mobile app.
import type { MonthMeals } from "@/features/meals/service";
import { BILLS, mealRate } from "./kinds";
import type { MoneyMonth } from "./service";

/**
 * Splits an amount in proportion to whole-number weights, in whole paisa that add up exactly.
 * Paisa left over from rounding go to the shares that lost the most, then to whoever is first.
 */
export function splitByWeight(paisa: number, weights: number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total === 0) return weights.map(() => 0);
  const shares = weights.map((weight) => Math.floor((paisa * weight) / total));
  const lost = weights.map((weight) => (paisa * weight) % total);
  const left = paisa - shares.reduce((a, b) => a + b, 0);
  const order = weights.map((_, i) => i).sort((a, b) => lost[b] - lost[a] || a - b);
  for (const i of order.slice(0, left)) shares[i]++;
  return shares;
}

export type PersonHisab = {
  id: string;
  username: string;
  image: string | null;
  isYou: boolean;
  meals: number;
  depositPaisa: number;
  mealPaisa: number;
  billPaisa: number;
  /** Their share of each bill. */
  bills: { id: string; name: string; sharePaisa: number }[];
  /** Deposits minus costs. Above zero they get money back, below zero they owe it. */
  balancePaisa: number;
};
export type Hisab = {
  /** Null until there are meals. */
  ratePaisa: number | null;
  meals: number;
  bazarPaisa: number;
  depositPaisa: number;
  billPaisa: number;
  /** Deposits not spent yet, or below zero when the mess has spent more than it was given. */
  inHandPaisa: number;
  /** Bazar that nobody can be charged for, because no meals were eaten. */
  unsharedPaisa: number;
  people: PersonHisab[];
  you: PersonHisab;
};

/** Works out one month. `money` and `meals` must be the same month of the same mess. */
export function workOutHisab(money: MoneyMonth, meals: Pick<MonthMeals, "people">): Hisab {
  const eaten = new Map(meals.people.map((p) => [p.id, p.total]));
  const counts = money.people.map((p) => eaten.get(p.id) ?? 0);
  const mealShares = splitByWeight(money.bazarPaisa, counts);
  const sum = (amounts: number[]) => amounts.reduce((a, b) => a + b, 0);

  const people = money.people.map((person, i): PersonHisab => {
    const depositPaisa = sum(
      money.deposits.filter((d) => d.membershipId === person.id).map((d) => d.amountPaisa),
    );
    const bills = money.bills.flatMap((bill) =>
      bill.shares
        .filter((s) => s.membershipId === person.id)
        .map((s) => ({ id: bill.id, name: bill.name ?? BILLS[bill.kind], sharePaisa: s.amountPaisa })),
    );
    const billPaisa = sum(bills.map((b) => b.sharePaisa));
    return {
      ...person,
      meals: counts[i],
      depositPaisa,
      mealPaisa: mealShares[i],
      billPaisa,
      bills,
      balancePaisa: depositPaisa - mealShares[i] - billPaisa,
    };
  });

  const depositPaisa = sum(people.map((p) => p.depositPaisa));
  const billPaisa = sum(people.map((p) => p.billPaisa));
  return {
    ratePaisa: mealRate(money.bazarPaisa, sum(counts)),
    meals: sum(counts),
    bazarPaisa: money.bazarPaisa,
    depositPaisa,
    billPaisa,
    inHandPaisa: depositPaisa - money.bazarPaisa - billPaisa,
    unsharedPaisa: money.bazarPaisa - sum(mealShares),
    people,
    you: people.find((p) => p.isYou)!,
  };
}
