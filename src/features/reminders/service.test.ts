import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { changeMeal } from "@/features/meals/service";
import {
  getSettings,
  isPushAddress,
  removeDevice,
  saveDevice,
  saveSettings,
  sendDue,
  sendTest,
  type Send,
} from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });
const today = "2026-12-20";
// Bangladesh is 6 hours ahead of UTC.
const at = (time: string, date = today) => new Date(`${date}T${time}:00+06:00`);
const device = (name: string) => ({ endpoint: `https://fcm.googleapis.com/${name}`, p256dh: "key", auth: "secret" });

let ids: Record<string, string>;
let got: string[];
let answer: Awaited<ReturnType<Send>>;
const send: Send = async ({ endpoint }, { title }) => {
  got.push(`${endpoint.split("/").at(-1)}: ${title}`);
  return answer;
};
const due = async (time: string, date?: string) => {
  got = [];
  await sendDue(db, send, at(time, date));
  return got.sort();
};

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate bazar_duties, memberships, messes, "user" cascade');
  answer = "sent";
  got = [];
  const names = ["rahim", "karim", "salma"];
  await db
    .insert(schema.user)
    .values(names.map((id) => ({ id, name: id, username: id, email: `${id}@example.com` })));
  const [mess] = await db.insert(schema.messes).values({ name: "Green" }).returning();
  const rows = await db
    .insert(schema.memberships)
    .values(["rahim", "karim"].map((userId) => ({ messId: mess.id, userId, joinedOn: "2026-12-01" })))
    .returning();
  ids = Object.fromEntries(rows.map((r) => [r.userId, r.id]));
  await db.insert(schema.bazarDuties).values([
    { messId: mess.id, date: today, membershipId: ids.rahim },
    { messId: mess.id, date: "2026-12-21", membershipId: ids.karim },
  ]);
  // Salma has no mess, so she never gets anything.
  for (const name of names) await saveDevice(db, name, device(name), "en");
});

describe("what is sent", () => {
  it("writes to each device in its own language", async () => {
    await saveDevice(db, "rahim", device("rahim"), "bn");
    expect(await due("10:00")).toEqual(["karim: Eating lunch today?", "rahim: আজ দুপুরে খাবেন?"]);
  });

  it("asks about lunch at 10 and dinner at 7, and tells tomorrow's shopper", async () => {
    expect(await due("10:00")).toEqual(["karim: Eating lunch today?", "rahim: Eating lunch today?"]);
    expect(await due("19:05")).toEqual([
      "karim: Eating dinner tonight?",
      "karim: Tomorrow is your bazar day",
      "rahim: Eating dinner tonight?",
    ]);
  });

  it("tells today's shopper in the morning", async () => {
    expect(await due("08:00")).toEqual(["rahim: It's your bazar day today"]);
  });

  it("sends nothing at other hours, even when the server was off at the right time", async () => {
    for (const time of ["00:00", "07:59", "09:30", "11:00", "18:59", "20:00"]) expect(await due(time)).toEqual([]);
  });

  it("sends each one once a day", async () => {
    await due("10:00");
    expect(await due("10:01")).toEqual([]);
    expect(await due("10:00", "2026-12-21")).toHaveLength(2);
  });

  it("skips a meal that is already cancelled", async () => {
    await changeMeal(db, "karim", ids.karim, today, { lunch: false }, today);
    expect(await due("10:00")).toEqual(["rahim: Eating lunch today?"]);
    expect(await due("19:00")).toContain("karim: Eating dinner tonight?");
  });

  it("stops for people who left", async () => {
    await db.update(schema.memberships).set({ leftOn: today });
    expect(await due("10:00")).toEqual([]);
  });
});

describe("choices", () => {
  it("lets each person turn meals and bazar off on their own", async () => {
    expect(await getSettings(db, "karim")).toEqual({ meals: true, bazar: true });
    await saveSettings(db, "karim", { meals: false });
    expect(await due("19:00")).toEqual(["karim: Tomorrow is your bazar day", "rahim: Eating dinner tonight?"]);
    await saveSettings(db, "rahim", { bazar: false });
    expect(await due("08:00")).toEqual([]);
    expect(await getSettings(db, "karim")).toEqual({ meals: false, bazar: true });
  });
});

describe("devices", () => {
  it("reminds every device someone uses, until it's turned off there", async () => {
    await saveDevice(db, "karim", device("karims-phone"), "en");
    expect(await due("10:00")).toHaveLength(3);
    await removeDevice(db, "rahim", device("karims-phone").endpoint);
    await removeDevice(db, "karim", device("karim").endpoint);
    expect(await due("10:00", "2026-12-21")).toEqual(["karims-phone: Eating lunch today?", "rahim: Eating lunch today?"]);
  });

  it("belongs to whoever turned it on last", async () => {
    await saveDevice(db, "rahim", device("karim"), "en");
    await saveSettings(db, "rahim", { bazar: false });
    expect(await due("19:00")).toEqual(["karim: Eating dinner tonight?", "rahim: Eating dinner tonight?"]);
  });

  it("forgets an address the browser gave up, and tries again after a failure", async () => {
    answer = "failed";
    expect(await due("10:00")).toHaveLength(2);
    answer = "gone";
    expect(await due("10:01")).toHaveLength(2);
    answer = "sent";
    expect(await due("10:00", "2026-12-21")).toEqual([]);
  });

  it("only sends a test to your own device", async () => {
    expect(await sendTest(db, "karim", device("rahim").endpoint, send)).toBe(false);
    expect(await sendTest(db, "karim", device("karim").endpoint, send)).toBe(true);
    expect(got).toEqual(["karim: Reminders are working"]);
  });

  it("only accepts addresses of real push services", () => {
    for (const good of [
      "https://fcm.googleapis.com/fcm/send/abc",
      "https://updates.push.services.mozilla.com/wpush/v2/abc",
      "https://web.push.apple.com/abc",
      "https://wns2-pn1p.notify.windows.com/w/?token=abc",
    ]) {
      expect(isPushAddress(good), good).toBe(true);
    }
    for (const bad of [
      "http://fcm.googleapis.com/a",
      "https://localhost/a",
      "https://fcm.googleapis.com:8443/a",
      "https://fcm.googleapis.com.evil.com/a",
      "https://evilpush.apple.com/a",
      "nonsense",
    ]) {
      expect(isPushAddress(bad), bad).toBe(false);
    }
  });
});
