"use server";

import { refresh } from "next/cache";
import type { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { getActionT } from "@/lib/i18n/action";
import { changeDuty, makeSchedule, type Duty, type ScheduleInput } from "./duties";
import type { T } from "@/lib/i18n";
import {
  billInput,
  depositInput,
  dutyInput,
  entryInput,
  fixedBillInput,
  id,
  messages,
  rentInput,
  scheduleInput,
  settingsInput,
  tripInput,
} from "./inputs";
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
  type MoneySettings,
} from "./service";

// Every action returns an error message, or null when it worked.
type Saved = Promise<string | null>;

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
  const input = settingsInput.parse(settings);
  if (!Object.keys(input).length) return null;
  const result = await saveMoneySettings(db, user.id, input);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

const remove = { trip: deleteTrip, deposit: deleteDeposit, bill: deleteBill };

export async function deleteEntryAction(kind: "trip" | "deposit" | "bill", entryId: string): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = entryInput.safeParse({ kind, entryId });
  if (!input.success) return t(messages["not-found"]);
  const result = await remove[input.data.kind](db, user.id, input.data.entryId);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function makeScheduleAction(form: ScheduleInput): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = scheduleInput(t).safeParse(form);
  if (!input.success) return input.error.issues[0].message;
  const result = await makeSchedule(db, user.id, input.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function changeDutyAction(form: Duty): Saved {
  const user = await requireUser();
  const t = await getActionT();
  const input = dutyInput(t).safeParse(form);
  if (!input.success) return t(messages["bad-person"]);
  const result = await changeDuty(db, user.id, input.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}
