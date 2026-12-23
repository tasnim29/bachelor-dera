import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { addDays } from "@/lib/dates";
import { dhakaDate } from "@/lib/dhaka-date";
import type { Lang } from "@/lib/i18n";
import { handle } from "./routes";

const client = new PGlite();
const db = drizzle(client, { schema });
const today = dhakaDate();

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate audit_log, messes, "user" cascade');
  await db
    .insert(schema.user)
    .values(["rahim", "karim", "salma"].map((id) => ({ id, name: id, username: id, email: `${id}@example.com` })));
});

type Call = { body?: unknown; query?: string; lang?: Lang; loginAt?: Date };
const call = (userId: string, route: string, { body, query = "", lang = "en", loginAt = new Date() }: Call = {}) => {
  const [method, path] = route.split(" ");
  return handle(db, {
    method,
    path,
    user: { id: userId, name: userId, username: userId, email: `${userId}@example.com`, image: null },
    loginAt,
    lang,
    query: new URLSearchParams(query),
    body,
  });
};
const ok = { status: 200, body: { ok: true } };

/** Rahim manages Green House and Karim lives there. Returns Karim's membership id. */
async function greenHouse() {
  expect(await call("rahim", "POST messes", { body: { name: "Green House" } })).toEqual(ok);
  const { body } = await call("karim", "GET messes", { query: "q=green" });
  const [mess] = (body as { messes: { id: string }[] }).messes;
  expect(await call("karim", "POST join", { body: { messId: mess.id } })).toEqual(ok);
  const me = (await call("rahim", "GET me")).body as { mess: { requests: { id: string }[] } };
  expect(await call("rahim", "POST requests/answer", { body: { requestId: me.mess.requests[0].id, accept: true } })).toEqual(ok);
  const after = (await call("karim", "GET me")).body as { mess: { members: { id: string; isYou: boolean }[] } };
  return after.mess.members.find((m) => m.isYou)!.id;
}

describe("the mobile API", () => {
  it("shows who you are, with no mess yet", async () => {
    expect(await call("salma", "GET me")).toEqual({
      status: 200,
      body: { user: { id: "salma", name: "salma", username: "salma", email: "salma@example.com", image: null }, mess: null, request: null },
    });
  });

  it("answers wrong input in the person's language", async () => {
    expect(await call("rahim", "POST messes", { body: { name: "x" }, lang: "bn" })).toEqual({
      status: 400,
      body: { error: "নাম ২ থেকে ৪০ অক্ষরের মধ্যে দিন।", code: "invalid" },
    });
  });

  it("runs a mess: joining, meals, bazar and the hisab", async () => {
    const karim = await greenHouse();
    const tomorrow = addDays(today, 1);
    expect(await call("karim", "POST meals/day", { body: { membershipId: karim, date: tomorrow, change: { lunch: false } } })).toEqual(ok);
    const meals = (await call("karim", "GET meals")).body as { upcoming: { days: { date: string; mine: { lunch: boolean } }[] } };
    expect(meals.upcoming.days.find((d) => d.date === tomorrow)?.mine.lunch).toBe(false);

    const trip = {
      date: today,
      shopperId: karim,
      paidFrom: "shopper",
      items: [{ category: "fish", name: "", amount: "380", quantity: "1" }],
    };
    expect(await call("karim", "POST trips", { body: trip })).toEqual(ok);
    const money = (await call("rahim", "GET money")).body as { money: { bazarPaisa: number }; hisab: { meals: number }; wrapped: { trips: number } };
    expect(money.money.bazarPaisa).toBe(38_000);
    expect(money.hisab.meals).toBeGreaterThan(0);
    expect(money.wrapped.trips).toBe(1);
  });

  it("keeps the manager's rules", async () => {
    const karim = await greenHouse();
    const rahim = ((await call("rahim", "GET me")).body as { mess: { members: { id: string }[] } }).mess.members[0].id;
    expect(await call("karim", "POST members/manager", { body: { membershipId: rahim } })).toMatchObject({
      status: 400,
      body: { code: "not-manager" },
    });
    expect(await call("karim", "POST members/remove", { body: { membershipId: karim, lastDay: today } })).toMatchObject({
      body: { code: "not-manager" },
    });
    expect(await call("rahim", "POST leave")).toMatchObject({ body: { code: "hand-over-first" } });
  });

  it("shows nothing of a mess to someone outside it", async () => {
    await greenHouse();
    expect(await call("salma", "GET money")).toMatchObject({ status: 400, body: { code: "no-mess" } });
    expect(await call("salma", "GET meals")).toMatchObject({ status: 400, body: { code: "no-mess" } });
    expect(await call("salma", "GET schedule")).toMatchObject({ status: 400, body: { code: "no-mess" } });
  });

  it("checks bazar input like the website does", async () => {
    const karim = await greenHouse();
    const trip = { date: today, shopperId: karim, paidFrom: "shopper", items: [{ category: "fish", name: "", amount: "abc", quantity: "" }] };
    expect(await call("karim", "POST trips", { body: trip })).toMatchObject({
      status: 400,
      body: { error: "Write the price of fish in taka, such as 650 or 82.50." },
    });
    expect(await call("karim", "POST trips", { body: { ...trip, id: "not-an-id" } })).toMatchObject({ body: { code: "not-found" } });
  });

  it("deletes an account only right after logging in again", async () => {
    const old = new Date(Date.now() - 10 * 60_000);
    expect(await call("salma", "DELETE account", { loginAt: old })).toMatchObject({ body: { code: "login-again" } });
    expect(await call("salma", "DELETE account")).toEqual(ok);
    await greenHouse();
    expect(await call("karim", "DELETE account")).toMatchObject({ body: { code: "in-mess" } });
  });

  it("keeps reminder settings, and refuses anything else", async () => {
    expect(await call("salma", "GET reminders")).toEqual({ status: 200, body: { meals: true, bazar: true } });
    expect(await call("salma", "POST reminders", { body: { bazar: false } })).toEqual(ok);
    expect(await call("salma", "GET reminders")).toEqual({ status: 200, body: { meals: true, bazar: false } });
    expect(await call("salma", "POST reminders", { body: { bazar: "no" } })).toMatchObject({ status: 400 });
    expect(await call("salma", "POST reminders", { body: {} })).toMatchObject({ status: 400 });
  });

  it("saves an uploaded picture only when it really is one", async () => {
    // The smallest GIF there is.
    const gif = "R0lGODlhAQABAAAAACw=";
    expect(await call("salma", "POST profile/picture", { body: { picture: gif } })).toEqual(ok);
    expect(await call("salma", "POST profile/picture", { body: { picture: Buffer.from("hello").toString("base64") } })).toMatchObject({
      body: { code: "not-an-image" },
    });
    expect(await call("salma", "POST profile/picture", { body: { picture: "%%%" } })).toMatchObject({ body: { error: "Choose a picture first." } });
  });

  it("knows only its own routes", async () => {
    expect(await call("rahim", "GET nothing")).toMatchObject({ status: 404 });
    expect(await call("rahim", "DELETE messes")).toMatchObject({ status: 404 });
  });
});
