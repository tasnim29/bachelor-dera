// The API for the mobile app. Each route checks its input, then calls the same service functions as the website,
// so the rules stay in one place. Free of any web framework, so it can be tested without a server.
import { z } from "zod";
import type { Db } from "@/db/types";
import { deleteAccount } from "@/features/auth/delete-account";
import { changeInput, messages as mealMessages, rangeInput } from "@/features/meals/inputs";
import { changeMeal, getMonth, getUpcoming, setMyRange } from "@/features/meals/service";
import { messages as messMessages, messName, uuid } from "@/features/mess/inputs";
import { leaveMess, removeMember } from "@/features/mess/leaving";
import {
  answerRequest,
  cancelMyRequest,
  createMess,
  getMyMess,
  getMyRequest,
  handOverManager,
  listMesses,
  requestToJoin,
} from "@/features/mess/service";
import { changeDuty, getSchedule, makeSchedule } from "@/features/money/duties";
import { workOutHisab } from "@/features/money/hisab";
import {
  billInput,
  depositInput,
  dutyInput,
  entryInput,
  fixedBillInput,
  id as entryId,
  messages as moneyMessages,
  rentInput,
  scheduleInput,
  settingsInput,
  tripInput,
} from "@/features/money/inputs";
import { getMonthPair } from "@/features/money/insights";
import { mealRate } from "@/features/money/kinds";
import {
  deleteBill,
  deleteDeposit,
  deleteTrip,
  saveBill,
  saveDeposit,
  saveFixedBills,
  saveMoneySettings,
  saveRents,
  saveTrip,
} from "@/features/money/service";
import { wrapMonth } from "@/features/money/wrapped";
import { isCharacter } from "@/features/profile/picture";
import { chooseCharacter, saveUpload } from "@/features/profile/service";
import { getSettings, saveSettings } from "@/features/reminders/service";
import { isDate } from "@/lib/dates";
import { translator, type Lang, type Plain, type T } from "@/lib/i18n";

/** `email` is only ever sent back to that same person, so the app can check their password again. */
export type ApiUser = { id: string; name: string; username: string; email: string; image: string | null };
export type ApiRequest = {
  method: string;
  /** Without "/api/v1/", such as "meals/day". */
  path: string;
  user: ApiUser;
  /** When this login started. Deleting the account needs a fresh one. */
  loginAt: Date;
  lang: Lang;
  query: URLSearchParams;
  body: unknown;
};
export type ApiResponse = { status: number; body: unknown };

type Context = { db: Db; req: ApiRequest; t: T; body: Record<string, unknown> };
type Result<E extends string> = { ok: true } | { ok: false; error: E };

const json = (body: unknown, status = 200): ApiResponse => ({ status, body });
/** A problem the person can fix. `error` is in their language, `code` is for the app. */
const problem = (error: string, code = "invalid"): ApiResponse => json({ error, code }, 400);
const done = json({ ok: true });

function answer<E extends string>(result: Result<E>, messages: Record<E, Plain>, t: T): ApiResponse {
  return result.ok ? done : problem(t(messages[result.error] as Plain), result.error);
}

/** The first problem with the input, in the person's language. */
const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Invalid input";
const month = (query: URLSearchParams) => {
  const value = query.get("month");
  return value && /^\d{4}-\d{2}$/.test(value) ? value : undefined;
};

const routes: Record<string, (c: Context) => Promise<ApiResponse>> = {
  // You, and your mess or the mess you're waiting for.
  "GET me": async ({ db, req }) => {
    const [mess, request] = await Promise.all([getMyMess(db, req.user.id), getMyRequest(db, req.user.id)]);
    return json({ user: req.user, mess, request });
  },

  // Finding and joining a mess
  "GET messes": async ({ db, req }) => json({ messes: await listMesses(db, (req.query.get("q") ?? "").trim().slice(0, 40)) }),
  "POST messes": async ({ db, req, t, body }) => {
    const name = messName.safeParse(body.name);
    if (!name.success) return problem(t("Use 2 to 40 characters for the name."));
    return answer(await createMess(db, req.user.id, name.data), messMessages, t);
  },
  "POST join": async ({ db, req, t, body }) => {
    const mess = uuid.safeParse(body.messId);
    if (!mess.success) return problem(t(messMessages["mess-not-found"]), "mess-not-found");
    return answer(await requestToJoin(db, req.user.id, mess.data), messMessages, t);
  },
  "DELETE join": async ({ db, req }) => {
    await cancelMyRequest(db, req.user.id);
    return done;
  },
  "POST requests/answer": async ({ db, req, t, body }) => {
    const input = z.object({ requestId: uuid, accept: z.boolean() }).safeParse(body);
    if (!input.success) return problem(t(messMessages["request-gone"]), "request-gone");
    return answer(await answerRequest(db, req.user.id, input.data.requestId, input.data.accept), messMessages, t);
  },
  "POST members/manager": async ({ db, req, t, body }) => {
    const member = uuid.safeParse(body.membershipId);
    if (!member.success) return problem(t(messMessages["member-gone"]), "member-gone");
    return answer(await handOverManager(db, req.user.id, member.data), messMessages, t);
  },
  "POST members/remove": async ({ db, req, t, body }) => {
    const input = z.object({ membershipId: uuid, lastDay: z.string().refine(isDate) }).safeParse(body);
    if (!input.success) return problem(t(messMessages["bad-last-day"]), "bad-last-day");
    return answer(await removeMember(db, req.user.id, input.data.membershipId, input.data.lastDay), messMessages, t);
  },
  "POST leave": async ({ db, req, t }) => answer(await leaveMess(db, req.user.id), messMessages, t),

  // Meals
  "GET meals": async ({ db, req }) => {
    const [month_, upcoming] = await Promise.all([
      getMonth(db, req.user.id, month(req.query)),
      getUpcoming(db, req.user.id),
    ]);
    return month_ && upcoming ? json({ month: month_, upcoming }) : problem("", "no-mess");
  },
  "POST meals/day": async ({ db, req, t, body }) => {
    const input = changeInput.safeParse(body);
    if (!input.success) return problem(t("That change isn't possible."));
    const { membershipId, date, change } = input.data;
    return answer(await changeMeal(db, req.user.id, membershipId, date, change), mealMessages, t);
  },
  "POST meals/range": async ({ db, req, t, body }) => {
    const input = rangeInput.safeParse(body);
    if (!input.success) return problem(t("Choose the first and last day."));
    const { from, to, eating } = input.data;
    return answer(await setMyRange(db, req.user.id, from, to, eating === "yes"), mealMessages, t);
  },

  // Bazar, rent, bills, deposits and the hisab
  "GET money": async ({ db, req }) => {
    const pair = await getMonthPair(db, req.user.id, month(req.query));
    if (!pair) return problem("", "no-mess");
    const { money, meals, previous, rateChange } = pair;
    const beforeRate = previous && mealRate(previous.money.bazarPaisa, previous.meals.total);
    return json({
      money,
      hisab: workOutHisab(money, meals),
      rateChange: rateChange && previous && { change: rateChange, previous: previous.money.month },
      wrapped: wrapMonth(money, meals),
      before: previous && beforeRate !== null ? { month: previous.money.month, ratePaisa: beforeRate } : null,
    });
  },
  "POST trips": async (c) => saveEntry(c, tripInput, saveTrip),
  "POST deposits": async (c) => saveEntry(c, depositInput, saveDeposit),
  "POST bills": async (c) => saveEntry(c, billInput, saveBill),
  "POST entries/delete": async ({ db, req, t, body }) => {
    const input = entryInput.safeParse(body);
    if (!input.success) return problem(t(moneyMessages["not-found"]), "not-found");
    const remove = { trip: deleteTrip, deposit: deleteDeposit, bill: deleteBill }[input.data.kind];
    return answer(await remove(db, req.user.id, input.data.entryId), moneyMessages, t);
  },
  "POST rents": async ({ db, req, t, body }) => {
    const input = rentInput(t).safeParse(body);
    if (!input.success) return problem(firstIssue(input.error));
    return answer(await saveRents(db, req.user.id, input.data), moneyMessages, t);
  },
  "POST fixed-bills": async ({ db, req, t, body }) => {
    const input = fixedBillInput(t).safeParse(body);
    if (!input.success) return problem(firstIssue(input.error));
    return answer(await saveFixedBills(db, req.user.id, input.data), moneyMessages, t);
  },
  "POST money-settings": async ({ db, req, t, body }) => {
    const input = settingsInput.safeParse(body);
    if (!input.success || !Object.keys(input.data).length) return problem(t("That change isn't possible."));
    return answer(await saveMoneySettings(db, req.user.id, input.data), moneyMessages, t);
  },

  // Bazar schedule
  "GET schedule": async ({ db, req }) => {
    const schedule = await getSchedule(db, req.user.id);
    return schedule ? json(schedule) : problem("", "no-mess");
  },
  "POST schedule": async ({ db, req, t, body }) => {
    const input = scheduleInput(t).safeParse(body);
    if (!input.success) return problem(firstIssue(input.error));
    return answer(await makeSchedule(db, req.user.id, input.data), moneyMessages, t);
  },
  "POST schedule/day": async ({ db, req, t, body }) => {
    const input = dutyInput(t).safeParse(body);
    if (!input.success) return problem(t(moneyMessages["bad-person"]), "bad-person");
    return answer(await changeDuty(db, req.user.id, input.data), moneyMessages, t);
  },

  // Profile and account
  "POST profile/character": async ({ db, req, t, body }) => {
    const name = body.character;
    if (name !== null && !isCharacter(name)) return problem(t("That change isn't possible."));
    await chooseCharacter(db, req.user.id, name);
    return done;
  },
  "POST profile/picture": async ({ db, req, t, body }) => {
    // A small photo or GIF, sent as base64 text.
    const picture = z.base64().max(3_000_000).safeParse(body.picture);
    if (!picture.success) return problem(t("Choose a picture first."));
    const result = await saveUpload(db, req.user.id, Uint8Array.from(atob(picture.data), (c) => c.charCodeAt(0)));
    if (result.ok) return done;
    return problem(
      t(result.error === "too-big" ? "That picture is too big. The limit is 2 MB." : "That file isn't a picture. Use a GIF, JPG, PNG or WebP."),
      result.error,
    );
  },

  // Reminders: the app shows them on the phone itself, at the same times and with the same settings as the website.
  "GET reminders": async ({ db, req }) => json(await getSettings(db, req.user.id)),
  "POST reminders": async ({ db, req, t, body }) => {
    const change = z.strictObject({ meals: z.boolean(), bazar: z.boolean() }).partial().safeParse(body);
    if (!change.success || !Object.keys(change.data).length) return problem(t("That change isn't possible."));
    await saveSettings(db, req.user.id, change.data);
    return done;
  },
  "DELETE account": async ({ db, req, t }) => {
    // The app logs in again just before, which checks the password.
    if (Date.now() - req.loginAt.getTime() > 5 * 60_000) return problem(t("Write your password again."), "login-again");
    const result = await deleteAccount(db, req.user.id);
    return result === "in-mess" ? problem(t("Leave your mess first, then delete your account."), "in-mess") : done;
  },
};

/** Checks a bazar trip, deposit or bill, then adds it, or replaces the one with `id`. */
async function saveEntry<Input>(
  { db, req, t, body }: Context,
  schema: (t: T) => z.ZodType<Input>,
  service: (db: Db, userId: string, id: string | null, input: Input) => Promise<Result<keyof typeof moneyMessages>>,
): Promise<ApiResponse> {
  const key = entryId.safeParse(body.id ?? null);
  if (!key.success) return problem(t(moneyMessages["not-found"]), "not-found");
  const input = schema(t).safeParse(body);
  if (!input.success) return problem(firstIssue(input.error));
  return answer(await service(db, req.user.id, key.data, input.data), moneyMessages, t);
}

export async function handle(db: Db, req: ApiRequest): Promise<ApiResponse> {
  const route = routes[`${req.method} ${req.path}`];
  if (!route) return json({ error: "Not found", code: "not-found" }, 404);
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? (req.body as Record<string, unknown>) : {};
  return route({ db, req, t: translator(req.lang), body });
}
