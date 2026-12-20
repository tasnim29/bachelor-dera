import { describe, expect, it } from "vitest";
import { shortName, withClearNames } from "./names";

it("adds the username only to people who share a name", () => {
  const people = [
    { name: "Karim", username: "dal_master" },
    { name: "Rahim", username: "rahim" },
    { name: "karim ", username: "cha_khor" },
  ];
  expect(withClearNames(people).map((p) => p.name)).toEqual(["Karim (@dal_master)", "Rahim", "karim  (@cha_khor)"]);
});

describe("shortName", () => {
  const people = ["Md. Saif Islam", "Jami Islam", "Karim Uddin (@cha_khor)", "Karim Uddin (@ghum)", "Mohammad", "মোঃ রহিম"];
  it.each([
    ["Md. Saif Islam", "Saif"],
    ["Jami Islam", "Jami"],
    ["Karim Uddin (@ghum)", "@ghum"],
    ["Mohammad", "Mohammad"],
    ["মোঃ রহিম", "রহিম"],
  ])("shows %s as %s", (name, short) => expect(shortName(name, people)).toBe(short));
});
