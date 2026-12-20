import { expect, it } from "vitest";
import { dhakaDate } from "./dhaka-date";

it("uses the Bangladesh date, six hours ahead of UTC", () => {
  expect(dhakaDate(new Date("2026-12-20T17:59:00Z"))).toBe("2026-12-20");
  expect(dhakaDate(new Date("2026-12-20T18:00:00Z"))).toBe("2026-12-21");
});
