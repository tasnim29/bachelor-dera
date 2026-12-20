import { expect, it } from "vitest";
import { parseUsername } from "./username";

it.each([
  ["ghum_pagol", "ghum_pagol"],
  [" @Ghum_Pagol ", "ghum_pagol"],
  ["420", "420"],
])("reads %j", (input, name) => expect(parseUsername(input)).toBe(name));

it.each(["", "ab", "ghum pagol", "ঘুম_পাগল", "a@b", "a".repeat(21)])("rejects %j", (input) =>
  expect(parseUsername(input)).toBeNull(),
);
