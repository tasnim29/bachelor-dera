"use server";

import { refresh } from "next/cache";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { getActionT } from "@/lib/i18n/action";
import type { Change } from "./day";
import { changeInput, messages, rangeInput } from "./inputs";
import { changeMeal, setMyRange } from "./service";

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
  const input = rangeInput.safeParse(Object.fromEntries(form));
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
