import { expect, it } from "vitest";
import { addDays, addMonths, eachDay, isDate, lastDayOf } from "./dates";

it("moves across months, years and leap days", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  expect(addMonths("2026-12", 1)).toBe("2027-01");
  expect(addMonths("2026-01", -1)).toBe("2025-12");
  expect(lastDayOf("2027-02")).toBe("2027-02-28");
});

it("lists days including both ends", () => {
  expect(eachDay("2026-12-30", "2027-01-01")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  expect(eachDay("2026-12-02", "2026-12-01")).toEqual([]);
});

it("accepts only real dates", () => {
  expect(isDate("2026-12-20")).toBe(true);
  for (const bad of ["2026-02-30", "2026-13-01", "20-12-2026", ""]) expect(isDate(bad)).toBe(false);
});
