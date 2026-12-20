import { describe, expect, it } from "vitest";
import { splitBill, splitByWeight, workOutHisab } from "./hisab";
import type { MoneyMonth } from "./service";

const add = (amounts: number[]) => amounts.reduce((a, b) => a + b, 0);

describe("splitByWeight", () => {
  it("shares in proportion", () => {
    expect(splitByWeight(18_000_00, [55, 305])).toEqual([2_750_00, 15_250_00]);
  });

  it("gives leftover taka to whoever lost the most to rounding", () => {
    expect(splitByWeight(100_00, [1, 1, 1])).toEqual([34_00, 33_00, 33_00]);
    expect(splitByWeight(10_00, [1, 5, 1])).toEqual([2_00, 7_00, 1_00]);
  });

  it("keeps the paisa of an amount together", () => {
    expect(splitByWeight(82_50, [0, 1, 1])).toEqual([0, 41_50, 41_00]);
    expect(splitByWeight(50, [0, 3])).toEqual([0, 50]);
  });

  it("charges nobody when there are no weights", () => {
    expect(splitByWeight(500, [0, 0])).toEqual([0, 0]);
  });

  it("always adds up exactly, stays within a taka of fair, and charges nothing for no meals", () => {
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
        expect(Math.abs(share - (paisa * weights[i]) / total)).toBeLessThan(200);
        if (!weights[i]) expect(share).toBe(0);
      });
    }
  });
});

describe("workOutHisab", () => {
  const person = (id: string) => ({ id, name: id, image: null, isYou: id === "a" });
  const deposit = (membershipId: string, amountPaisa: number) => ({
    id: membershipId + amountPaisa,
    date: "2026-12-01",
    membershipId,
    amountPaisa,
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
    fixedBills: [],
    rents: [],
    usesDeposits: false,
    usesBills: true,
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
            paidBy: null,
            fixed: false,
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
    expect(hisab.you.bills).toEqual([{ id: "wifi", kind: "wifi", name: null, amountPaisa: 100_01 }]);
    expect(hisab.people[1].bills).toEqual([]);
  });

  it("takes a bill someone paid for everyone off what they pay", () => {
    const trip = { date: "2026-12-02", items: [], canEdit: false };
    const hisab = workOutHisab(
      money({
        bazarPaisa: 3_000_00,
        trips: [
          { ...trip, id: "store", shopperId: "a", paidFrom: "mess", totalPaisa: 2_500_00 },
          { ...trip, id: "own", shopperId: "b", paidFrom: "shopper", totalPaisa: 500_00 },
        ],
        rents: [
          { membershipId: "a", amountPaisa: 4_000_00 },
          { membershipId: "b", amountPaisa: 3_500_00 },
        ],
        bills: [
          {
            id: "electricity",
            date: "2026-12-05",
            kind: "electricity",
            name: null,
            amountPaisa: 1_200_00,
            paidBy: "a",
            fixed: false,
            canEdit: false,
            addedBy: null,
            shares: ["a", "b", "c"].map((membershipId) => ({ membershipId, amountPaisa: 400_00 })),
          },
        ],
      }),
      meals(10, 10, 10),
    );
    // Rent 4,000 + food 1,000 + electricity 400 - 1,200 already paid.
    expect(hisab.you).toMatchObject({ costPaisa: 5_400_00, paidPaisa: 1_200_00, balancePaisa: -4_200_00 });
    expect(hisab.people[1]).toMatchObject({ bazarPaidPaisa: 500_00, balancePaisa: -4_400_00 });
    expect(hisab.people[2].balancePaisa).toBe(-1_400_00);
    // What they pay together is exactly the rent and the store's bill.
    expect(hisab).toMatchObject({ unpaidBazarPaisa: 2_500_00, unpaidBillPaisa: 0, inHandPaisa: -10_000_00 });
    expect(add(hisab.people.map((p) => p.balancePaisa))).toBe(hisab.inHandPaisa);
  });

  it("gives the same answer as a paper khata", () => {
    // Meals, own bazar, rent, and the total written on paper. Names are made up.
    const khata = {
      Arif: [35, 715, 2100, 5091],
      Babu: [60, 1015 + 1790 + 126 + 100 + 60, 2350, 4828],
      Choyon: [33, 2600, 2350, 3307],
      Dipu: [51, 2120 + 200, 2300, 4878],
      Emon: [67, 1510, 2300, 6880],
      Fahim: [35, 150, 2300, 5856],
      Galib: [30, 2120, 2300, 3513],
      Hridoy: [29, 1690, 0, 1569],
    };
    const rows = Object.entries(khata);
    const own = { date: "2026-11-10", items: [], canEdit: false, paidFrom: "shopper" as const };
    const bill = { date: "2026-11-28", kind: "other" as const, paidBy: null, fixed: false, canEdit: false, addedBy: null };
    const hisab = workOutHisab(
      money({
        people: rows.map(([id]) => person(id)),
        bazarPaisa: 25_333_00,
        trips: [
          ...rows.map(([id, [, bazar]]) => ({ ...own, id, shopperId: id, totalPaisa: bazar * 100 })),
          { ...own, id: "shop", shopperId: "Arif", paidFrom: "mess", totalPaisa: 11_137_00 },
        ],
        rents: rows.map(([id, [, , rent]]) => ({ membershipId: id, amountPaisa: rent * 100 })),
        bills: Object.entries({ gas: 1080, wifi: 1000, cook: 3500, current: 3000, rubbish: 200 }).map(([name, taka]) => ({
          ...bill,
          id: name,
          name,
          amountPaisa: taka * 100,
          shares: splitBill(taka * 100, 8).map((amountPaisa, i) => ({ membershipId: rows[i][0], amountPaisa })),
        })),
      }),
      { people: rows.map(([id, [total]]) => ({ ...person(id), total })) },
    );
    expect(hisab).toMatchObject({ ratePaisa: 74_51, meals: 340, billPaisa: 8_780_00, rentPaisa: 16_000_00 });
    // Paper rounds every part up or down on its own, so it can be a taka away. The app's total is exact.
    rows.forEach(([, [, , , paper]], i) => {
      expect(Math.abs(hisab.people[i].balancePaisa % 100)).toBe(0);
      expect(Math.abs(-hisab.people[i].balancePaisa / 100 - paper)).toBeLessThanOrEqual(1);
    });
    expect(hisab.people[2].mealDuePaisa).toBe(-141_00);
    expect(hisab).toMatchObject({ toCollectPaisa: 35_917_00, toReturnPaisa: 0, unpaidBazarPaisa: 11_137_00 });
  });

  it("says so when there is bazar but nobody has eaten", () => {
    const hisab = workOutHisab(money({ bazarPaisa: 500_00 }), meals(0, 0, 0));
    expect(hisab).toMatchObject({ ratePaisa: null, unsharedPaisa: 500_00, inHandPaisa: -500_00 });
    expect(hisab.you.balancePaisa).toBe(0);
  });
});
