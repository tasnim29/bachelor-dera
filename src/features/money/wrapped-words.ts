// Words for Mess Wrapped. Pure, and shared by the website and the mobile app.
import type { T } from "@/lib/i18n";
import { CATEGORIES } from "./kinds";
import type { Person } from "./service";
import type { Wrapped } from "./wrapped";

/** "Rahim", "Rahim and Karim" or "Rahim, Karim and Salma". */
export function names(people: Person[], t: T) {
  const all = people.map((p) => (p.isYou ? t("You") : p.name));
  return all.length === 1 ? all[0] : t("{a} and {b}", { a: all.slice(0, -1).join(", "), b: all.at(-1)! });
}

/** The short summary that the Share button sends, one line each. */
export function shareLines(w: Wrapped, messName: string, t: T): string[] {
  const month = t.date(`${w.month}-01`, { month: "long" });
  return [
    t("{mess} in {month}: {meals} meals, {bazar} of bazar, meal rate {rate}.", {
      mess: messName,
      month,
      meals: w.meals,
      bazar: t.taka(w.bazarPaisa),
      rate: t.taka(w.ratePaisa ?? 0),
    }),
    w.eater && t("Khadok of the month: {names}, {count} meals", { names: names(w.eater.people, t), count: w.eater.value }),
    w.shopper && t("Bazar hero: {names}, {amount}", { names: names(w.shopper.people, t), amount: t.taka(w.shopper.value) }),
    w.host && t("Host of the month: {names}, {count} guest meals", { names: names(w.host.people, t), count: w.host.value }),
    w.battle && t("Team {name} wins", { name: t(CATEGORIES[w.battle[0].category].label) }),
    t("Made with Bachelor Dera"),
  ].filter((line): line is string => Boolean(line));
}
