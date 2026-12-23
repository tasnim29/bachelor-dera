// Bazar turns. Pure, and shared by the server, the website and the mobile app.
import { addDays } from "@/lib/dates";
import { splitEvenly } from "./kinds";

export type Duty = { date: string; membershipId: string };

/**
 * Shares days out so that nobody has more than one day above anyone else.
 * People take turns in the order given, a few days in a row, and the first ones get any extra day.
 */
export function shareDays(days: string[], people: string[], inARow: number): Duty[] {
  const left = splitEvenly(days.length, people.length);
  const duties: Duty[] = [];
  while (duties.length < days.length) {
    people.forEach((membershipId, i) => {
      const turn = Math.min(inARow, left[i]);
      left[i] -= turn;
      for (let n = 0; n < turn; n++) duties.push({ date: days[duties.length], membershipId });
    });
  }
  return duties;
}

export type Turn = { membershipId: string; days: string[] };

/** Groups each person's days in a row into turns. Starts with the turn `today` is in, or the next one. */
export function turnsFrom(duties: Duty[], today: string): Turn[] {
  const turns: Turn[] = [];
  for (const { date, membershipId } of duties) {
    const last = turns.at(-1);
    if (last?.membershipId === membershipId && addDays(last.days.at(-1)!, 1) === date) last.days.push(date);
    else turns.push({ membershipId, days: [date] });
  }
  return turns.filter((turn) => turn.days.at(-1)! >= today);
}
