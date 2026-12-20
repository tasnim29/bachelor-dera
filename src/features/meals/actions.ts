"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { isDate } from "@/lib/dates";
import type { Plain } from "@/lib/i18n";
import { getActionT } from "@/lib/i18n/action";
import { MAX_GUESTS, type Change } from "./day";
import { changeMeal, setMyRange, type MealError } from "./service";

const messages: Record<MealError, Plain> = {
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
  const t = await getActionT();
  if (!input.success) return t("That change isn't possible.");
  const result = await changeMeal(db, user.id, input.data.membershipId, input.data.date, input.data.change);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export type RangeState = { error: string | null; done: string | null };

export async function setRangeAction(_: RangeState, form: FormData): Promise<RangeState> {
  const user = await requireUser();
  const t = await getActionT();
  const input = z
    .object({ from: date, to: date, eating: z.enum(["yes", "no"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) return { error: t("Choose the first and last day."), done: null };
  const { from, to } = input.data;
  const eating = input.data.eating === "yes";
  const result = await setMyRange(db, user.id, from, to, eating);
  refresh();
  if (!result.ok) return { error: t(messages[result.error]), done: null };
  const name = (day: string) => t.date(day, { day: "numeric", month: "short" });
  const done =
    from === to
      ? t(eating ? "Meals are on for {day}." : "Meals are off for {day}.", { day: name(from) })
      : t(eating ? "Meals are on from {from} to {to}." : "Meals are off from {from} to {to}.", {
          from: name(from),
          to: name(to),
        });
  return { error: null, done };
}
