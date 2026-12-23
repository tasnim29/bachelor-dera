// Checks for meal input. Shared by the server actions and the API for the mobile app.
import { z } from "zod";
import { isDate } from "@/lib/dates";
import type { Plain } from "@/lib/i18n";
import { MAX_GUESTS } from "./day";
import type { MealError } from "./service";

export const messages: Record<MealError, Plain> = {
  "no-mess": "You're not in a mess any more. Refresh this page.",
  "not-allowed": "Only the manager can change someone else's meals.",
  "past-day": "That day has passed. Ask your manager to change it.",
  "bad-date": "Choose days within the next 60 days, with the last day after the first.",
};

export const date = z.string().refine(isDate);
export const guests = z.int().min(0).max(MAX_GUESTS);
export const changeInput = z.object({
  membershipId: z.uuid(),
  date,
  change: z
    .strictObject({ lunch: z.boolean(), dinner: z.boolean(), guestLunch: guests, guestDinner: guests })
    .partial()
    .refine((change) => Object.keys(change).length > 0),
});

export const rangeInput = z.object({ from: date, to: date, eating: z.enum(["yes", "no"]) });
