import { describe, expect, it } from "vitest";
import type { Day } from "@/features/meals/day";
import type { MonthMeals } from "@/features/meals/service";
import type { MoneyMonth } from "./service";
import { wrapMonth } from "./wrapped";

const person = (id: string, isYou = false) => ({ id, name: id, image: null, isYou });
const people = [person("rahim", true), person("karim"), person("salma")];
const day = (lunch: boolean, dinner: boolean, guestLunch = 0, guestDinner = 0): Day => ({ lunch, dinner, guestLunch, guestDinner });
const full = day(true, true);

function monthOf(rows: [string, (Day | null)[]][]): Pick<MonthMeals, "people" | "rows" | "total"> {
  const counted = rows.map(([date, days]) => ({
    date,
    days,
    total: days.reduce((sum, d) => sum + (d ? Number(d.lunch) + Number(d.dinner) + d.guestLunch + d.guestDinner : 0), 0),
  }));
  return { people: people.map((p) => ({ ...p, total: 0 })), rows: counted, total: counted.reduce((s, r) => s + r.total, 0) };
}

const trip = (date: string, shopperId: string, totalPaisa: number) => ({ date, shopperId, totalPaisa });
function moneyOf(trips: ReturnType<typeof trip>[], byCategory: MoneyMonth["byCategory"] = [], today = "2027-02-03"): MoneyMonth {
  const bazarPaisa = trips.reduce((s, t) => s + t.totalPaisa, 0);
  return { month: "2027-01", today, people, trips, byCategory, bazarPaisa } as unknown as MoneyMonth;
}

describe("wrapMonth", () => {
  const meals = monthOf([
    ["2027-01-02", [day(true, true, 0, 2), day(false, true), full]],
    ["2027-01-01", [full, full, day(false, false)]],
  ]);
  const money = moneyOf(
    [trip("2027-01-02", "karim", 50_000), trip("2027-01-01", "salma", 30_000), trip("2027-01-01", "karim", 25_000)],
    [
      { category: "fish", amountPaisa: 60_000 },
      { category: "rice", amountPaisa: 30_000 },
      { category: "chicken", amountPaisa: 15_000 },
    ],
  );

  it("adds up the month", () => {
    expect(wrapMonth(money, meals)).toMatchObject({
      soFar: false,
      meals: 11,
      guestMeals: 2,
      bazarPaisa: 105_000,
      trips: 3,
      ratePaisa: 9545,
    });
  });

  it("finds the winners, and ties share first place", () => {
    const wrapped = wrapMonth(money, meals);
    expect(wrapped.eater).toEqual({ people: [people[0]], value: 4 });
    expect(wrapped.host).toEqual({ people: [people[0]], value: 2 });
    expect(wrapped.shopper).toEqual({ people: [people[1]], value: 75_000, trips: 2 });
    expect(wrapped.biggestBazar).toEqual({ date: "2027-01-01", amountPaisa: 55_000 });
    expect(wrapped.busiestKitchen).toEqual({ date: "2027-01-02", meals: 7 });
    expect(wrapped.battle?.map((c) => c.category)).toEqual(["fish", "chicken"]);
    const tie = monthOf([["2027-01-01", [full, full, null]]]);
    expect(wrapMonth(moneyOf([]), tie).eater?.people.map((p) => p.id)).toEqual(["rahim", "karim"]);
  });

  it("tells you your part", () => {
    expect(wrapMonth(money, meals).you).toEqual({ meals: 6, percent: 55, rank: 1 });
  });

  it("leaves out what didn't happen", () => {
    const quiet = monthOf([["2027-01-01", [day(false, false), null, null]]]);
    expect(wrapMonth(moneyOf([], [], "2027-01-05"), quiet)).toMatchObject({
      soFar: true,
      meals: 0,
      ratePaisa: null,
      eater: null,
      host: null,
      shopper: null,
      biggestBazar: null,
      busiestKitchen: null,
      battle: null,
      you: null,
    });
  });
});
