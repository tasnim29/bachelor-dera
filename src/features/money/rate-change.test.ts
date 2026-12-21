import { describe, expect, it } from "vitest";
import { explainRate, figuresOf, roundToTotal, type MonthFigures } from "./rate-change";
import type { MoneyMonth } from "./service";

const fig = (meals: number, days: number, categories: MonthFigures["categories"]): MonthFigures => ({ meals, days, categories });
const spent = (amountPaisa: number) => ({ amountPaisa, pricedPaisa: 0, pricedMilli: 0, allPriced: false });
const sumOf = (change: NonNullable<ReturnType<typeof explainRate>>) =>
  change.mealsEffectPaisa + change.categories.reduce((sum, c) => sum + c.effectPaisa, 0);

describe("roundToTotal", () => {
  it("gives leftovers to the biggest fractions", () => {
    expect(roundToTotal([1.6, 1.3, 0.1], 3)).toEqual([2, 1, 0]);
  });
  it("takes away from the smallest fractions when rounding went over", () => {
    expect(roundToTotal([1.1, 1.3], 1)).toEqual([0, 1]);
  });
  it("handles nothing", () => {
    expect(roundToTotal([], 0)).toEqual([]);
  });
});

describe("explainRate", () => {
  it("needs meals in both months", () => {
    expect(explainRate(fig(0, 30, {}), fig(100, 30, { rice: spent(5000) }))).toBeNull();
    expect(explainRate(fig(100, 30, { rice: spent(5000) }), fig(0, 3, {}))).toBeNull();
  });

  it("blames fewer meals when the bazar a day stayed the same", () => {
    // 300 taka a day both months. 10 meals a day, then 8.
    const change = explainRate(fig(300, 30, { fish: spent(900_000) }), fig(248, 31, { fish: spent(930_000) }))!;
    expect([change.beforePaisa, change.nowPaisa]).toEqual([3000, 3750]);
    expect(change.mealsEffectPaisa).toBe(750);
    expect(change.categories).toEqual([]);
    expect(change.mealsPerDay).toEqual({ before: 10, now: 8 });
  });

  it("blames the category that cost more", () => {
    const change = explainRate(
      fig(300, 30, { fish: spent(600_000), rice: spent(300_000) }),
      fig(300, 30, { fish: spent(750_000), rice: spent(300_000) }),
    )!;
    expect(change.changePaisa).toBe(500);
    expect(change.mealsEffectPaisa).toBe(0);
    expect(change.categories).toMatchObject([
      { category: "fish", effectPaisa: 500, perDayPaisa: { before: 20_000, now: 25_000 } },
    ]);
  });

  it("compares a running month by the day", () => {
    // A whole month against 10 days of the same spending and eating.
    const change = explainRate(fig(600, 30, { eggs: spent(1_200_000) }), fig(200, 10, { eggs: spent(400_000) }))!;
    expect(change.changePaisa).toBe(0);
    expect(change.mealsEffectPaisa).toBe(0);
    expect(change.categories).toEqual([]);
  });

  it("always adds up exactly to the change, even with odd numbers", () => {
    const before = fig(331, 30, { fish: spent(812_377), rice: spent(301_001), store: spent(77_777), dal: spent(13) });
    const now = fig(217, 19, { fish: spent(651_119), beef: spent(222_222), store: spent(99_999), eggs: spent(41_003) });
    const change = explainRate(before, now)!;
    expect(sumOf(change)).toBe(change.changePaisa);
    expect(change.categories.map((c) => c.category)).toContain("rice");
    for (const [a, b] of change.categories.slice(1).map((c, i) => [change.categories[i], c])) {
      expect(Math.abs(a.effectPaisa)).toBeGreaterThanOrEqual(Math.abs(b.effectPaisa));
    }
  });

  it("separates a higher price from buying more", () => {
    const fish = (taka: number, kg: number) => ({ amountPaisa: taka * 100, pricedPaisa: taka * 100, pricedMilli: kg * 1000, allPriced: true });
    // 10 kg at 320 for 300 meals, then 10 kg at 380 for the same meals.
    const change = explainRate(fig(300, 30, { fish: fish(3200, 10) }), fig(300, 30, { fish: fish(3800, 10) }))!;
    expect(change.categories[0]).toMatchObject({
      category: "fish",
      effectPaisa: 200,
      price: { unit: "kg", beforePaisa: 32_000, nowPaisa: 38_000, effectPaisa: 200 },
      perMeal: { unit: "kg", before: 10_000 / 300, now: 10_000 / 300 },
    });
  });

  it("leaves out amounts bought when some lines have no quantity", () => {
    const now = { amountPaisa: 500_000, pricedPaisa: 400_000, pricedMilli: 10_000, allPriced: false };
    const before = { amountPaisa: 300_000, pricedPaisa: 300_000, pricedMilli: 10_000, allPriced: true };
    const [fish] = explainRate(fig(300, 30, { fish: before }), fig(300, 30, { fish: now }))!.categories;
    expect(fish.price).toMatchObject({ beforePaisa: 30_000, nowPaisa: 40_000 });
    expect(fish.perMeal).toBeNull();
  });
});

describe("figuresOf", () => {
  it("adds up categories and quantities, and counts days", () => {
    const line = (category: string, amountPaisa: number, quantityMilli: number | null) => ({ category, name: null, amountPaisa, quantityMilli });
    const trips = [
      { items: [line("fish", 38_000, 1000), line("fish", 20_000, null), line("store", 50_000, 2000)] },
      { items: [line("eggs", 15_000, 12_000)] },
    ] as unknown as MoneyMonth["trips"];
    const rows = [{}, {}, {}] as never;
    expect(figuresOf({ trips }, { total: 9, rows })).toEqual({
      meals: 9,
      days: 3,
      categories: {
        fish: { amountPaisa: 58_000, pricedPaisa: 38_000, pricedMilli: 1000, allPriced: false },
        store: { amountPaisa: 50_000, pricedPaisa: 0, pricedMilli: 0, allPriced: false },
        eggs: { amountPaisa: 15_000, pricedPaisa: 15_000, pricedMilli: 12_000, allPriced: true },
      },
    });
  });
});
