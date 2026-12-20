"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { isDate } from "@/lib/dates";
import type { Plain, T } from "@/lib/i18n";
import { getActionT } from "@/lib/i18n/action";
import { parseTaka } from "@/lib/money";
import { changeDuty, makeSchedule, type Duty, type ScheduleInput } from "./duties";
import { BILL_KEYS, CATEGORIES, CATEGORY_KEYS, MAX_LINES, MAX_NAME, MAX_PAISA, parseQuantity } from "./kinds";
import {
  deleteBill,
  deleteDeposit,
  deleteTrip,
  saveBill,
  saveDeposit,
  saveFixedBills,
  saveRents,
  saveTrip,
  saveMoneySettings,
  sameBill,
  type MoneyError,
  type MoneySettings,
} from "./service";

// Every action returns an error message, or null when it worked.
type Saved = Promise<string | null>;

const messages: Record<MoneyError, Plain> = {
  "no-mess": "You're not in a mess any more. Refresh this page.",
  "not-allowed": "Only the manager, or the person who added it, can do that.",
  "not-found": "Someone already deleted that. Refresh this page.",
  "bad-date": "Choose a day up to today, when that person lived in this mess.",
  "bad-person": "Choose people who lived in this mess that month.",
};

const id = z.uuid().nullable();
const date = (t: T) => z.string(t("Choose a date.")).refine(isDate, t("Choose a date."));
const name = (t: T) => z
  .string()
  .trim()
  .max(MAX_NAME, t("Keep names under {count} letters.", { count: MAX_NAME }))
  .transform((text) => text || null);

const amount = (t: T, what = t("the amount")) =>
  z.string().transform((text, ctx) => {
    const paisa = parseTaka(text);
    if (paisa && paisa <= MAX_PAISA) return paisa;
    ctx.addIssue({
      code: "custom",
      message: paisa ? t("{what} is too big. The most is 10 lakh taka.", { what }) : t("Write {what} in taka, such as 650 or 82.50.", { what }),
    });
    return z.NEVER;
  });

const line = (t: T) => z
  .object({ category: z.enum(CATEGORY_KEYS), name: name(t), amount: z.string(), quantity: z.string() })
  .transform(({ category, name, amount: taka, quantity }, ctx) => {
    const { unit } = CATEGORIES[category];
    const label = t(CATEGORIES[category].label);
    const price = amount(t, t("the price of {item}", { item: label.toLowerCase() })).safeParse(taka);
    const quantityMilli = unit && quantity.trim() ? parseQuantity(quantity) : null;
    if (!price.success) {
      ctx.addIssue({ code: "custom", message: price.error.issues[0].message });
      return z.NEVER;
    }
    if (unit && quantity.trim() && !quantityMilli) {
      ctx.addIssue({ code: "custom", message: t("Write the {unit} of {item} as a number, or leave it empty.", { unit: t(unit), item: label.toLowerCase() }) });
      return z.NEVER;
    }
    return { category, name, amountPaisa: price.data, quantityMilli };
  });

const tripInput = (t: T) => z.object({
  date: date(t),
  shopperId: z.uuid(),
  paidFrom: z.enum(["mess", "shopper"]),
  items: z
    .array(line(t))
    .min(1, t("Tap what you bought first."))
    .max(MAX_LINES, t("A trip can have up to {count} items.", { count: MAX_LINES })),
});
const depositInput = (t: T) => z
  .object({ date: date(t), membershipId: z.uuid(), amount: amount(t) })
  .transform(({ amount: amountPaisa, ...rest }) => ({ ...rest, amountPaisa }));
const billInput = (t: T) => z
  .object({
    date: date(t),
    kind: z.enum(BILL_KEYS),
    name: name(t),
    amount: amount(t),
    paidBy: z.union([z.uuid(), z.literal("").transform(() => null)]),
    memberIds: z.array(z.uuid()).min(1, t("Choose at least one person to pay.")).max(200),
  })
  .transform(({ amount: amountPaisa, ...rest }) => ({ ...rest, amountPaisa }));

/** Checks the input, then saves it with one of the service functions. */
async function save<Input>(
  schema: (t: T) => z.ZodType<Input>,
  service: (database: typeof db, userId: string, id: string | null, input: Input) => ReturnType<typeof saveTrip>,
  entryId: string | null,
  raw: unknown,
): Saved {
  const user = await requireUser();
  const key = id.safeParse(entryId);
  const t = await getActionT();
  const input = schema(t).safeParse(raw);
  if (!key.success) return t(messages["not-found"]);
  if (!input.success) return input.error.issues[0].message;
  const result = await service(db, user.id, key.data, input.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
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

const rentInput = (t: T) => z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  rents: z
    .array(
      z.object({ membershipId: z.uuid(), amount: z.string() }).transform(({ membershipId, amount: taka }, ctx) => {
        // Empty means no rent.
        const amountPaisa = taka.trim() ? parseTaka(taka) : 0;
        if (amountPaisa !== null && amountPaisa <= MAX_PAISA) return { membershipId, amountPaisa };
        ctx.addIssue({ code: "custom", message: t("Write rent in taka, such as 3500, or leave it empty.") });
        return z.NEVER;
      }),
    )
    .min(1)
    .max(200),
});

export async function saveRentsAction(form: RentForm): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = rentInput(t).safeParse(form);
  if (!input.success) return input.error.issues[0].message;
  const result = await saveRents(db, user.id, input.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export type FixedBillForm = { month: string; bills: { kind: string; name: string; amount: string }[] };

const fixedBillInput = (t: T) => z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  bills: z
    .array(z.object({ kind: z.enum(BILL_KEYS), name: name(t), amount: z.string() }))
    .max(30)
    // An empty amount means the bill doesn't repeat.
    .transform((rows) => rows.filter((row) => row.amount.trim()))
    .pipe(
      z.array(
        z
          .object({ kind: z.enum(BILL_KEYS), name: z.string().nullable(), amount: amount(t) })
          .transform(({ amount: amountPaisa, kind, name }) => ({ kind, amountPaisa, name: kind === "other" ? name : null })),
      ),
    )
    // Rent has its own form.
    .refine((rows) => rows.every((row) => row.kind !== "rent"))
    .refine((rows) => rows.every((row) => row.kind !== "other" || row.name), t("Write what each bill is for."))
    .refine((rows) => rows.every((row, i) => rows.findIndex((r) => sameBill(r, row)) === i), t("Write each bill only once.")),
});

export async function saveFixedBillsAction(form: FixedBillForm): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = fixedBillInput(t).safeParse(form);
  if (!input.success) return input.error.issues[0].message;
  const result = await saveFixedBills(db, user.id, input.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function saveMoneySettingsAction(settings: Partial<MoneySettings>): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = z.object({ usesDeposits: z.boolean(), usesBills: z.boolean() }).partial().parse(settings);
  if (!Object.keys(input).length) return null;
  const result = await saveMoneySettings(db, user.id, input);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

const remove = { trip: deleteTrip, deposit: deleteDeposit, bill: deleteBill };

export async function deleteEntryAction(kind: "trip" | "deposit" | "bill", entryId: string): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = z.object({ kind: z.enum(["trip", "deposit", "bill"]), entryId: z.uuid() }).safeParse({ kind, entryId });
  if (!input.success) return t(messages["not-found"]);
  const result = await remove[input.data.kind](db, user.id, input.data.entryId);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function makeScheduleAction(form: ScheduleInput): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = z
    .object({
      month: z.string().regex(/^\d{4}-\d{2}$/),
      memberIds: z.array(z.uuid()).min(1, t("Choose at least one person.")).max(200),
      inARow: z.int().min(1).max(31),
    })
    .safeParse(form);
  if (!input.success) return input.error.issues[0].message;
  const result = await makeSchedule(db, user.id, input.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function changeDutyAction(form: Duty): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = z.object({ date: date(t), membershipId: z.uuid() }).safeParse(form);
  if (!input.success) return t(messages["bad-person"]);
  const result = await changeDuty(db, user.id, input.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}
