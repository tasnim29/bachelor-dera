// Who gets reminded of what, and when. Free of any web framework so the mobile app can share it.
import { and, eq, inArray, isNull, lt } from "drizzle-orm";
import { bazarDuties, meals, memberships, pushDevices, reminderSettings, remindersSent } from "@/db/schema";
import type { Db } from "@/db/types";
import { USUAL_DAY } from "@/features/meals/day";
import { addDays } from "@/lib/dates";
import { dhakaDate, dhakaHour } from "@/lib/dhaka-date";
import { translator, type Lang } from "@/lib/i18n";

type Kind = (typeof remindersSent.$inferSelect)["kind"];

/** The hour each reminder goes out, in Bangladesh time. */
const HOURS: Record<Kind, number> = { "bazar-today": 8, lunch: 10, dinner: 19, "bazar-tomorrow": 19 };

export type Message = { title: string; body: string; url: string; tag: string };
export type Device = { endpoint: string; p256dh: string; auth: string };
export type Settings = { meals: boolean; bazar: boolean };
/** "gone" means the browser gave up this address, so it should be forgotten. */
export type Send = (device: Device, message: Message) => Promise<"sent" | "gone" | "failed">;

export function messageFor(kind: Kind, today: string, lang: Lang): Message {
  const t = translator(lang);
  switch (kind) {
    case "lunch":
      return {
        title: t("Eating lunch today?"),
        body: t("You're counted for lunch. Tap to cancel it if you won't eat."),
        url: "/meals",
        tag: kind,
      };
    case "dinner":
      return {
        title: t("Eating dinner tonight?"),
        body: t("You're counted for dinner. Tap to cancel it if you won't eat."),
        url: "/meals",
        tag: kind,
      };
    case "bazar-today":
      return {
        title: t("It's your bazar day today"),
        body: t("Tap to write down what you buy."),
        url: "/bazar",
        tag: "bazar",
      };
    case "bazar-tomorrow":
      return {
        title: t("Tomorrow is your bazar day"),
        body: t("{day}. Tap to see the schedule.", {
          day: t.date(addDays(today, 1), { weekday: "long", day: "numeric", month: "long" }),
        }),
        url: "/bazar",
        tag: "bazar",
      };
  }
}

// Browsers only ever hand out addresses on these hosts. Anything else could be used to make our server call it.
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)+push\.(services\.mozilla|apple)\.com|([\w-]+\.)+notify\.windows\.com)$/;

export function isPushAddress(endpoint: string): boolean {
  const url = URL.parse(endpoint);
  return url?.protocol === "https:" && !url.port && PUSH_HOSTS.test(url.hostname);
}

/** Turns reminders on for a device. If someone else used it before, it's yours now. */
export async function saveDevice(db: Db, userId: string, { endpoint, p256dh, auth }: Device, lang: Lang): Promise<boolean> {
  if (!isPushAddress(endpoint)) return false;
  const device = { userId, p256dh, auth, lang };
  await db
    .insert(pushDevices)
    .values({ endpoint, ...device })
    .onConflictDoUpdate({ target: pushDevices.endpoint, set: device });
  return true;
}

export async function removeDevice(db: Db, userId: string, endpoint: string): Promise<void> {
  await db.delete(pushDevices).where(and(eq(pushDevices.endpoint, endpoint), eq(pushDevices.userId, userId)));
}

export async function getSettings(db: Db, userId: string): Promise<Settings> {
  const [saved] = await db
    .select({ meals: reminderSettings.meals, bazar: reminderSettings.bazar })
    .from(reminderSettings)
    .where(eq(reminderSettings.userId, userId));
  return saved ?? { meals: true, bazar: true };
}

export async function saveSettings(db: Db, userId: string, change: Partial<Settings>): Promise<void> {
  await db
    .insert(reminderSettings)
    .values({ userId, ...change })
    .onConflictDoUpdate({ target: reminderSettings.userId, set: change });
}

/** Sends a test to one of your own devices. */
export async function sendTest(db: Db, userId: string, endpoint: string, send: Send): Promise<boolean> {
  const [device] = await db
    .select()
    .from(pushDevices)
    .where(and(eq(pushDevices.endpoint, endpoint), eq(pushDevices.userId, userId)));
  if (!device) return false;
  const t = translator(device.lang);
  const message = {
    title: t("Reminders are working"),
    body: t("This is how they look and sound."),
    url: "/",
    tag: "test",
  };
  return (await send(device, message)) === "sent";
}

/**
 * Sends every reminder that is due now. Safe to call as often as you like: each goes out once a day.
 * A reminder is only due for an hour, so a server that was off doesn't send lunch's in the evening.
 */
export async function sendDue(db: Db, send: Send, now = new Date()): Promise<number> {
  const today = dhakaDate(now);
  const hour = dhakaHour(now);
  const kinds = (Object.keys(HOURS) as Kind[]).filter((kind) => HOURS[kind] === hour);
  if (!kinds.length) return 0;

  // Only people who live in a mess and have a device to remind.
  const rows = await db
    .select({
      userId: memberships.userId,
      membershipId: memberships.id,
      joinedOn: memberships.joinedOn,
      device: pushDevices,
      meals: reminderSettings.meals,
      bazar: reminderSettings.bazar,
    })
    .from(memberships)
    .innerJoin(pushDevices, eq(pushDevices.userId, memberships.userId))
    .leftJoin(reminderSettings, eq(reminderSettings.userId, memberships.userId))
    .where(isNull(memberships.leftOn));
  if (!rows.length) return 0;
  const people = new Map(rows.map((row) => [row.userId, row]));
  const ids = [...people.values()].map((p) => p.membershipId);

  const tomorrow = addDays(today, 1);
  const [changed, duties] = await Promise.all([
    db
      .select({ id: meals.membershipId, lunch: meals.lunch, dinner: meals.dinner })
      .from(meals)
      .where(and(inArray(meals.membershipId, ids), eq(meals.date, today))),
    db
      .select({ id: bazarDuties.membershipId, date: bazarDuties.date })
      .from(bazarDuties)
      .where(and(inArray(bazarDuties.membershipId, ids), inArray(bazarDuties.date, [today, tomorrow]))),
  ]);

  const wants = (person: (typeof rows)[number], kind: Kind): boolean => {
    const id = person.membershipId;
    if (kind === "lunch" || kind === "dinner") {
      // Someone who already cancelled, or is away, has nothing to decide.
      const day = changed.find((m) => m.id === id) ?? USUAL_DAY;
      return person.meals !== false && person.joinedOn <= today && day[kind];
    }
    const date = kind === "bazar-today" ? today : tomorrow;
    return person.bazar !== false && duties.some((d) => d.id === id && d.date === date);
  };

  let sent = 0;
  const remind = async (userId: string, kind: Kind) => {
    // Claim it first, so two servers running at once can't both send it.
    const claimed = await db
      .insert(remindersSent)
      .values({ userId, kind, date: today })
      .onConflictDoNothing()
      .returning();
    if (!claimed.length) return;
    const devices = rows.filter((row) => row.userId === userId).map((row) => row.device);
    const results = await Promise.all(
      devices.map(async (device) => {
        const result = await send(device, messageFor(kind, today, device.lang));
        if (result === "gone") await removeDevice(db, userId, device.endpoint);
        return result;
      }),
    );
    if (results.includes("sent")) sent++;
    else if (results.includes("failed")) {
      // Nothing got through, so leave it for the next try.
      await db
        .delete(remindersSent)
        .where(and(eq(remindersSent.userId, userId), eq(remindersSent.kind, kind), eq(remindersSent.date, today)));
    }
  };
  await Promise.all(
    [...people.values()].flatMap((person) =>
      kinds.filter((kind) => wants(person, kind)).map((kind) => remind(person.userId, kind)),
    ),
  );
  await db.delete(remindersSent).where(lt(remindersSent.date, addDays(today, -7)));
  return sent;
}
