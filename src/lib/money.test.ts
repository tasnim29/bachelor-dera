import { describe, expect, it } from "vitest";
import { formatTaka, parseTaka } from "./money";

describe("parseTaka", () => {
  it.each([
    ["120", 12000],
    ["1,250.50", 125050],
    [" 0.5 ", 50],
    ["19.99", 1999],
  ])("reads %s", (input, paisa) => expect(parseTaka(input)).toBe(paisa));

  it.each(["", "-5", "abc", "1.234", "1e5"])("rejects %j", (input) =>
    expect(parseTaka(input)).toBeNull(),
  );
});

describe("formatTaka", () => {
  it.each([
    [12000, "৳120"],
    [12345650, "৳1,23,456.50"],
    [-25000, "-৳250"],
    [0, "৳0"],
  ])("formats %i", (paisa, text) => expect(formatTaka(paisa)).toBe(text));
});
