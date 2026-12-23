import { describe, expect, it } from "vitest";
import { translator } from "@/lib/i18n";
import { explainRate, type MonthFigures } from "./rate-change";
import { describeRateChange } from "./rate-change-words";

const fig = (meals: number, days: number, categories: MonthFigures["categories"]): MonthFigures => ({ meals, days, categories });
const spent = (amountPaisa: number) => ({ amountPaisa, pricedPaisa: 0, pricedMilli: 0, allPriced: false });
const t = translator("en");

describe("describeRateChange", () => {
  it("puts the biggest part first and adds up the smallest ones", () => {
    const before = fig(300, 30, { fish: spent(300_000), rice: spent(300_000), dal: spent(100_000), eggs: spent(100_000), oil: spent(100_000), spices: spent(100_000) });
    const now = fig(240, 30, { fish: spent(450_000), rice: spent(310_000), dal: spent(110_000), eggs: spent(90_000), oil: spent(120_000), spices: spent(105_000) });
    const change = explainRate(before, now)!;
    const words = describeRateChange(change, "2026-12", "2026-11", false, t);
    expect(words.title).toBe("Why the meal rate went up");
    expect(words.summary).toBe("৳49.38 a meal in December, ৳33.33 in November.");
    const sizes = words.rows.map((r) => Math.abs(r.effect));
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    expect(words.rows.map((r) => r.key)).toContain("meals");
    expect(words.rows.map((r) => r.key)).toContain("rest");
    expect(words.rows.reduce((sum, r) => sum + r.effect, 0)).toBe(change.changePaisa);
    expect(words.note).toBe("It compares numbers only, never people.");
  });

  it("warns when a running month is only a few days old", () => {
    const words = describeRateChange(explainRate(fig(300, 30, { rice: spent(300_000) }), fig(30, 3, { rice: spent(40_000) }))!, "2026-12", "2026-11", true, translator("bn"));
    expect(words.note).toMatch(/^এখন পর্যন্ত মাত্র ৩ দিন/);
    expect(words.summary).toContain("এখন পর্যন্ত");
  });
});
