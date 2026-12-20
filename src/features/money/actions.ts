"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { isDate } from "@/lib/dates";
import { parseTaka } from "@/lib/money";
import { changeDuty, makeSchedule, type Duty, type ScheduleInput } from "./duties";
import { BILL_KEYS, CATEGORIES, CATEGORY_KEYS, MAX_LINES, MAX_NAME, MAX_PAISA, parseQuantity } from "./kinds";
import {
  deleteBill,
  deleteDeposit,
  deleteTrip,
  saveBill,
  saveDeposit,
  saveRents,
  saveTrip,
  saveMoneySettings,
  type MoneyError,
  type MoneySettings,
} from "./service";

// Every action returns an error message, or null when it worked.
type Saved = Promise<string | null>;

const messages: Record<MoneyError, string> = {
  "no-mess": "You're not in a mess any more. Refresh this page.",
  "not-allowed": "Only the manager, or the person who added it, can do that.",
  "not-found": "Someone already deleted that. Refresh this page.",
  "bad-date": "Choose a day up to today, when that person lived in this mess.",
  "bad-person": "Choose people who lived in this mess that month.",
};

const id = z.uuid().nullable();
const date = z.string("Choose a date.").refine(isDate, "Choose a date.");
const name = z
  .string()
  .trim()
  .max(MAX_NAME, `Keep names under ${MAX_NAME} letters.`)
  .transform((text) => text || null);

const amount = (what: string) =>
  z.string().transform((text, ctx) => {
    const paisa = parseTaka(text);
    if (paisa && paisa <= MAX_PAISA) return paisa;
    ctx.addIssue({
      code: "custom",
      message: paisa ? `${what} is too big. The most is 10 lakh taka.` : `Write ${what} in taka, such as 650 or 82.50.`,
    });
    return z.NEVER;
  });

const line = z
  .object({ category: z.enum(CATEGORY_KEYS), name, amount: z.string(), quantity: z.string() })
  .transform(({ category, name, amount: taka, quantity }, ctx) => {
    const { label, unit } = CATEGORIES[category];
    const price = amount(`the price of ${label.toLowerCase()}`).safeParse(taka);
    const quantityMilli = unit && quantity.trim() ? parseQuantity(quantity) : null;
    if (!price.success) {
      ctx.addIssue({ code: "custom", message: price.error.issues[0].message });
      return z.NEVER;
    }
    if (unit && quantity.trim() && !quantityMilli) {
      ctx.addIssue({ code: "custom", message: `Write the ${unit} of ${label.toLowerCase()} as a number, or leave it empty.` });
      return z.NEVER;
    }
    return { category, name, amountPaisa: price.data, quantityMilli };
  });

const tripInput = z.object({
  date,
  shopperId: z.uuid(),
  paidFrom: z.enum(["mess", "shopper"]),
  items: z.array(line).min(1, "Tap what you bought first.").max(MAX_LINES, `A trip can have up to ${MAX_LINES} items.`),
});
const depositInput = z
  .object({ date, membershipId: z.uuid(), amount: amount("the amount") })
  .transform(({ amount: amountPaisa, ...rest }) => ({ ...rest, amountPaisa }));
const billInput = z
  .object({
    date,
    kind: z.enum(BILL_KEYS),
    name,
    amount: amount("the amount"),
    paidBy: z.union([z.uuid(), z.literal("").transform(() => null)]),
    memberIds: z.array(z.uuid()).min(1, "Choose at least one person to pay.").max(200),
  })
  .transform(({ amount: amountPaisa, ...rest }) => ({ ...rest, amountPaisa }));

/** Checks the input, then saves it with one of the service functions. */
async function save<Input>(
  schema: z.ZodType<Input>,
  service: (database: typeof db, userId: string, id: string | null, input: Input) => ReturnType<typeof saveTrip>,
  entryId: string | null,
  raw: unknown,
): Saved {
  const user = await requireUser();
  const key = id.safeParse(entryId);
  const input = schema.safeParse(raw);
  if (!key.success) return messages["not-found"];
  if (!input.success) return input.error.issues[0].message;
  const result = await service(db, user.id, key.data, input.data);
  refresh();
  return result.ok ? null : messages[result.error];
}

export type TripForm = {
  date: string;
  shopperId: string;
  paidFrom: string;
  items: { category: string; name: string; amount: string; quantity: string }[];
};
export type DepositForm = { date: string; membershipId: string; amount: string };
export type BillForm = {
  date: string;
  kind: string;
  name: string;
  amount: string;
  /** Empty when no member has paid it. */
  paidBy: string;
  memberIds: string[];
};
export type RentForm = { month: string; rents: { membershipId: string; amount: string }[] };

export async function saveTripAction(entryId: string | null, form: TripForm): Saved {
  return save(tripInput, saveTrip, entryId, form);
}

export async function saveDepositAction(entryId: string | null, form: DepositForm): Saved {
  return save(depositInput, saveDeposit, entryId, form);
}

export async function saveBillAction(entryId: string | null, form: BillForm): Saved {
  return save(billInput, saveBill, entryId, form);
}

const rentInput = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  rents: z
    .array(
      z.object({ membershipId: z.uuid(), amount: z.string() }).transform(({ membershipId, amount: taka }, ctx) => {
        // Empty means no rent.
        const amountPaisa = taka.trim() ? parseTaka(taka) : 0;
        if (amountPaisa !== null && amountPaisa <= MAX_PAISA) return { membershipId, amountPaisa };
        ctx.addIssue({ code: "custom", message: "Write rent in taka, such as 3500, or leave it empty." });
        return z.NEVER;
      }),
    )
    .min(1)
    .max(200),
});

export async function saveRentsAction(form: RentForm): Saved {
  const user = await requireUser();
  const input = rentInput.safeParse(form);
  if (!input.success) return input.error.issues[0].message;
  const result = await saveRents(db, user.id, input.data);
  refresh();
  return result.ok ? null : messages[result.error];
}

export async function saveMoneySettingsAction(settings: Partial<MoneySettings>): Saved {
  const user = await requireUser();
  const input = z.object({ usesDeposits: z.boolean(), usesBills: z.boolean() }).partial().parse(settings);
  if (!Object.keys(input).length) return null;
  const result = await saveMoneySettings(db, user.id, input);
  refresh();
  return result.ok ? null : messages[result.error];
}

const remove = { trip: deleteTrip, deposit: deleteDeposit, bill: deleteBill };

export async function deleteEntryAction(kind: "trip" | "deposit" | "bill", entryId: string): Saved {
  const user = await requireUser();
  const input = z.object({ kind: z.enum(["trip", "deposit", "bill"]), entryId: z.uuid() }).safeParse({ kind, entryId });
  if (!input.success) return messages["not-found"];
  const result = await remove[input.data.kind](db, user.id, input.data.entryId);
  refresh();
  return result.ok ? null : messages[result.error];
}

export async function makeScheduleAction(form: ScheduleInput): Saved {
  const user = await requireUser();
  const input = z
    .object({
      month: z.string().regex(/^\d{4}-\d{2}$/),
      memberIds: z.array(z.uuid()).min(1, "Choose at least one person.").max(200),
      inARow: z.int().min(1).max(31),
    })
    .safeParse(form);
  if (!input.success) return input.error.issues[0].message;
  const result = await makeSchedule(db, user.id, input.data);
  refresh();
  return result.ok ? null : messages[result.error];
}

export async function changeDutyAction(form: Duty): Saved {
  const user = await requireUser();
  const input = z.object({ date, membershipId: z.uuid() }).safeParse(form);
  if (!input.success) return messages["bad-person"];
  const result = await changeDuty(db, user.id, input.data);
  refresh();
  return result.ok ? null : messages[result.error];
}
