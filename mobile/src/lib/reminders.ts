// Reminders, set on the phone itself: the same times, words and settings as the website's.
// The phone keeps them even when the app is closed. They are set again whenever the app opens or meals change,
// so a meal turned off never gets a reminder. No push server is needed, which keeps it free.
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import type { Upcoming } from "@/features/meals/service";
import type { Schedule } from "@/features/money/duties";
import { HOURS, messageFor, type Kind } from "@/features/reminders/messages";
import type { Settings } from "@/features/reminders/service";
import { addDays } from "@/lib/dates";
import type { Lang } from "@/lib/i18n";

type Call = <T>(path: string) => Promise<T>;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

const web = Platform.OS === "web";

/** Asks for permission the first time. True when reminders can be shown. */
export async function allowReminders(ask: boolean): Promise<boolean> {
  if (web) return false;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", { name: "Reminders", importance: Notifications.AndroidImportance.HIGH });
  }
  const now = await Notifications.getPermissionsAsync();
  if (now.granted || !ask) return now.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** When each reminder is due, in Bangladesh time, for today and the days ahead. */
export function plan(settings: Settings, upcoming: Upcoming, schedule: Schedule | null, now: Date) {
  const due: { kind: Kind; date: string; at: Date }[] = [];
  const at = (date: string, hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:00:00+06:00`);
  for (const { date, mine } of upcoming.days) {
    if (!settings.meals) break;
    if (mine.lunch) due.push({ kind: "lunch", date, at: at(date, HOURS.lunch) });
    if (mine.dinner) due.push({ kind: "dinner", date, at: at(date, HOURS.dinner) });
  }
  if (settings.bazar && schedule) {
    for (const { date, membershipId } of schedule.months.flatMap((m) => m.duties)) {
      if (membershipId !== upcoming.membershipId) continue;
      due.push({ kind: "bazar-today", date, at: at(date, HOURS["bazar-today"]) });
      // The evening before, the reminder is written as on the day it goes out.
      due.push({ kind: "bazar-tomorrow", date: addDays(date, -1), at: at(addDays(date, -1), HOURS["bazar-tomorrow"]) });
    }
  }
  return due.filter((d) => d.at > now);
}

/** Sets this phone's reminders again from the server's latest. Does nothing without permission. */
export async function syncReminders(call: Call, lang: Lang): Promise<void> {
  if (!(await allowReminders(false))) return;
  try {
    const [settings, meals, schedule] = await Promise.all([
      call<Settings>("reminders"),
      call<{ upcoming: Upcoming }>("meals"),
      call<Schedule>("schedule").catch(() => null),
    ]);
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const { kind, date, at } of plan(settings, meals.upcoming, schedule, new Date())) {
      const message = messageFor(kind, date, lang);
      await Notifications.scheduleNotificationAsync({
        content: { title: message.title, body: message.body, data: { url: message.url } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: "reminders" },
      });
    }
  } catch {
    // Not in a mess, or no internet: keep what was set before.
  }
}

/** Turns every reminder on this phone off, such as when logging out. */
export async function clearReminders(): Promise<void> {
  if (!web) await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

/** Shows one right away, to check that reminders work. */
export async function testReminder(title: string, body: string): Promise<boolean> {
  if (!(await allowReminders(true))) return false;
  await Notifications.scheduleNotificationAsync({ content: { title, body, data: { url: "/" } }, trigger: null });
  return true;
}
