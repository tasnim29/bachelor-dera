"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { formatDate, isDate } from "@/lib/dates";
import { MAX_GUESTS, type Change } from "./day";
import { changeMeal, setMyRange, type MealError } from "./service";

const messages: Record<MealError, string> = {
  "no-mess": "You're not in a mess any more. Refresh this page.",
  "not-allowed": "Only the manager can change someone else's meals.",
  "past-day": "That day has passed. Ask your manager to change it.",
  "bad-date": "Choose days within the next 60 days, with the last day after the first.",
};

const date = z.string().refine(isDate);
const guests = z.int().min(0).max(MAX_GUESTS);
const changeInput = z.object({
  membershipId: z.uuid(),
  date,
  change: z
    .strictObject({ lunch: z.boolean(), dinner: z.boolean(), guestLunch: guests, guestDinner: guests })
    .partial()
    .refine((change) => Object.keys(change).length > 0),
});

/** Returns an error message, or null when it was saved. */
export async function changeMealAction(
  membershipId: string,
  day: string,
  change: Change,
): Promise<string | null> {
  const user = await requireUser();
  const input = changeInput.safeParse({ membershipId, date: day, change });
  if (!input.success) return "That change isn't possible.";
  const result = await changeMeal(db, user.id, input.data.membershipId, input.data.date, input.data.change);
  refresh();
  return result.ok ? null : messages[result.error];
}

export type RangeState = { error: string | null; done: string | null };

export async function setRangeAction(_: RangeState, form: FormData): Promise<RangeState> {
  const user = await requireUser();
  const input = z
    .object({ from: date, to: date, eating: z.enum(["yes", "no"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: "Choose the first and last day.", done: null };
  const { from, to } = input.data;
  const eating = input.data.eating === "yes";
  const result = await setMyRange(db, user.id, from, to, eating);
  refresh();
  if (!result.ok) return { error: messages[result.error], done: null };
  const name = (day: string) => formatDate(day, { day: "numeric", month: "short" });
  const when = from === to ? `on ${name(from)}` : `from ${name(from)} to ${name(to)}`;
  return { error: null, done: `Meals are ${eating ? "on" : "off"} ${when}.` };
}
