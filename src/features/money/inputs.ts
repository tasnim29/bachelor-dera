// Checks for money input. Shared by the server actions and the API for the mobile app.
import { z } from "zod";
import { isDate } from "@/lib/dates";
import type { Plain, T } from "@/lib/i18n";
import { parseTaka } from "@/lib/money";
import { BILL_KEYS, CATEGORIES, CATEGORY_KEYS, MAX_LINES, MAX_NAME, MAX_PAISA, parseQuantity } from "./kinds";
import { sameBill, type MoneyError } from "./service";

export const messages: Record<MoneyError, Plain> = {
  "no-mess": "You're not in a mess any more. Refresh this page.",
  "not-allowed": "Only the manager, or the person who added it, can do that.",
  "not-found": "Someone already deleted that. Refresh this page.",
  "bad-date": "Choose a day up to today, when that person lived in this mess.",
  "bad-person": "Choose people who lived in this mess that month.",
};

export const id = z.uuid().nullable();
export const date = (t: T) => z.string(t("Choose a date.")).refine(isDate, t("Choose a date."));
export const name = (t: T) => z
  .string()
  .trim()
  .max(MAX_NAME, t("Keep names under {count} letters.", { count: MAX_NAME }))
  .transform((text) => text || null);

export const amount = (t: T, what = t("the amount")) =>
  z.string().transform((text, ctx) => {
    const paisa = parseTaka(text);
    if (paisa && paisa <= MAX_PAISA) return paisa;
    ctx.addIssue({
      code: "custom",
      message: paisa ? t("{what} is too big. The most is 10 lakh taka.", { what }) : t("Write {what} in taka, such as 650 or 82.50.", { what }),
    });
    return z.NEVER;
  });

export const line = (t: T) => z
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

export const tripInput = (t: T) => z.object({
  date: date(t),
  shopperId: z.uuid(),
  paidFrom: z.enum(["mess", "shopper"]),
  items: z
    .array(line(t))
    .min(1, t("Tap what you bought first."))
    .max(MAX_LINES, t("A trip can have up to {count} items.", { count: MAX_LINES })),
});
export const depositInput = (t: T) => z
  .object({ date: date(t), membershipId: z.uuid(), amount: amount(t) })
  .transform(({ amount: amountPaisa, ...rest }) => ({ ...rest, amountPaisa }));
export const billInput = (t: T) => z
  .object({
    date: date(t),
    kind: z.enum(BILL_KEYS),
    name: name(t),
    amount: amount(t),
    paidBy: z.union([z.uuid(), z.literal("").transform(() => null)]),
    memberIds: z.array(z.uuid()).min(1, t("Choose at least one person to pay.")).max(200),
  })
  .transform(({ amount: amountPaisa, ...rest }) => ({ ...rest, amountPaisa }));

export const rentInput = (t: T) => z.object({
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

export const fixedBillInput = (t: T) => z.object({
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

export const scheduleInput = (t: T) =>
  z.object({
    month: z.string().regex(/^\d{4}-\d{2}$/),
    memberIds: z.array(z.uuid()).min(1, t("Choose at least one person.")).max(200),
    inARow: z.int().min(1).max(31),
  });
export const dutyInput = (t: T) => z.object({ date: date(t), membershipId: z.uuid() });
export const settingsInput = z.object({ usesDeposits: z.boolean(), usesBills: z.boolean() }).partial();
export const entryInput = z.object({ kind: z.enum(["trip", "deposit", "bill"]), entryId: z.uuid() });
