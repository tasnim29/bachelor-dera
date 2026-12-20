import { describe, expect, it } from "vitest";
import { mealRate, parseQuantity, splitEvenly } from "./kinds";

describe("splitEvenly", () => {
  it.each([
    [100_00, 3],
    [1, 7],
    [12_345_67, 11],
    [600_00, 6],
  ])("splits %i paisa between %i people with nothing lost", (paisa, people) => {
    const shares = splitEvenly(paisa, people);
    expect(shares).toHaveLength(people);
    expect(shares.reduce((a, b) => a + b)).toBe(paisa);
    expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
  });
});

describe("parseQuantity", () => {
  it.each([
    ["2.5", 2500],
    [" 12 ", 12000],
    ["0.25", 250],
  ])("reads %s", (text, milli) => expect(parseQuantity(text)).toBe(milli));

  it.each(["", "0", "-1", "1.2345", "two"])("rejects %j", (text) =>
    expect(parseQuantity(text)).toBeNull(),
  );
});

it("works out the meal rate to the nearest paisa", () => {
  expect(mealRate(18_000_00, 360)).toBe(50_00);
  expect(mealRate(100_00, 3)).toBe(33_33);
  expect(mealRate(100_00, 0)).toBeNull();
});
