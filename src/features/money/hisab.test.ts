import { describe, expect, it } from "vitest";
import { splitByWeight, workOutHisab } from "./hisab";
import type { MoneyMonth } from "./service";

const add = (amounts: number[]) => amounts.reduce((a, b) => a + b, 0);

describe("splitByWeight", () => {
  it("shares in proportion", () => {
    expect(splitByWeight(18_000_00, [55, 305])).toEqual([2_750_00, 15_250_00]);
  });

  it("gives leftover paisa to whoever lost the most to rounding", () => {
    expect(splitByWeight(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(splitByWeight(10, [1, 5, 1])).toEqual([2, 7, 1]);
  });

  it("charges nobody when there are no weights", () => {
    expect(splitByWeight(500, [0, 0])).toEqual([0, 0]);
  });

  it("always adds up exactly, stays within a paisa of fair, and charges nothing for no meals", () => {
    // A small repeatable random number generator, so a failure can be repeated.
    let seed = 7;
    const random = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
    for (let round = 0; round < 2000; round++) {
      const paisa = random(50_000_000);
      const weights = Array.from({ length: 1 + random(25) }, () => random(90));
      const total = add(weights);
      if (!total) continue;
      const shares = splitByWeight(paisa, weights);
      expect(add(shares)).toBe(paisa);
      shares.forEach((share, i) => {
        expect(Math.abs(share - (paisa * weights[i]) / total)).toBeLessThan(1);
        if (!weights[i]) expect(share).toBe(0);
      });
    }
  });
});

describe("workOutHisab", () => {
  const person = (id: string) => ({ id, username: id, image: null, isYou: id === "a" });
  const deposit = (membershipId: string, amountPaisa: number) => ({
    id: membershipId + amountPaisa,
    date: "2026-12-01",
    membershipId,
    amountPaisa,
    fromBazar: false,
    canEdit: false,
    addedBy: null,
  });
  const money = (part: Partial<MoneyMonth>): MoneyMonth => ({
    month: "2026-12",
    firstMonth: "2026-12",
    today: "2026-12-31",
    isManager: false,
    myId: "a",
    people: ["a", "b", "c"].map(person),
    bazarPaisa: 0,
    byCategory: [],
    trips: [],
    deposits: [],
    bills: [],
    ...part,
  });
  const meals = (...totals: number[]) => ({
    people: totals.map((total, i) => ({ ...person("abc"[i]), total })),
  });

  it("matches the example in docs/product.md", () => {
    const hisab = workOutHisab(money({ bazarPaisa: 18_000_00, deposits: [deposit("a", 3_000_00)] }), meals(55, 305, 0));
    expect(hisab.ratePaisa).toBe(50_00);
    expect(hisab.you).toMatchObject({ meals: 55, mealPaisa: 2_750_00, balancePaisa: 250_00 });
    expect(hisab.people[2]).toMatchObject({ mealPaisa: 0, balancePaisa: 0 });
  });

  it("takes bills off too, and all balances together equal the money in hand", () => {
    const hisab = workOutHisab(
      money({
        bazarPaisa: 1_000_01,
        deposits: [deposit("a", 900_00), deposit("b", 400_00), deposit("a", 50_50)],
        bills: [
          {
            id: "wifi",
            date: "2026-12-05",
            kind: "wifi",
            name: null,
            amountPaisa: 200_01,
            canEdit: false,
            addedBy: null,
            shares: [
              { membershipId: "a", amountPaisa: 100_01 },
              { membershipId: "c", amountPaisa: 100_00 },
            ],
          },
        ],
      }),
      meals(7, 11, 13),
    );
    expect(hisab).toMatchObject({ depositPaisa: 1350_50, billPaisa: 200_01, inHandPaisa: 150_48, unsharedPaisa: 0 });
    expect(add(hisab.people.map((p) => p.mealPaisa))).toBe(1_000_01);
    expect(add(hisab.people.map((p) => p.balancePaisa))).toBe(hisab.inHandPaisa);
    expect(hisab.people[2].balancePaisa).toBeLessThan(0);
    expect(hisab.you.bills).toEqual([{ id: "wifi", name: "Wi-Fi", sharePaisa: 100_01 }]);
    expect(hisab.people[1].bills).toEqual([]);
  });

  it("says so when there is bazar but nobody has eaten", () => {
    const hisab = workOutHisab(money({ bazarPaisa: 500_00 }), meals(0, 0, 0));
    expect(hisab).toMatchObject({ ratePaisa: null, unsharedPaisa: 500_00, inHandPaisa: -500_00 });
    expect(hisab.you.balancePaisa).toBe(0);
  });
});
