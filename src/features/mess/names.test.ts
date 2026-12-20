import { expect, it } from "vitest";
import { withClearNames } from "./names";

it("adds the username only to people who share a name", () => {
  const people = [
    { name: "Karim", username: "dal_master" },
    { name: "Rahim", username: "rahim" },
    { name: "karim ", username: "cha_khor" },
  ];
  expect(withClearNames(people).map((p) => p.name)).toEqual(["Karim (@dal_master)", "Rahim", "karim  (@cha_khor)"]);
});
