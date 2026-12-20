import "server-only";
import { db } from "@/db";
import { publicKey, sendPush } from "./push";
import { sendDue } from "./service";

// Kept across hot reloads in development, so there is only ever one timer.
const globalForTimer = globalThis as unknown as { reminderTimer?: NodeJS.Timeout };

/** Looks for due reminders every minute, for as long as the server runs. */
export function startReminders() {
  if (!publicKey) return;
  clearInterval(globalForTimer.reminderTimer);
  let busy = false;
  globalForTimer.reminderTimer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      await sendDue(db, sendPush);
    } catch (error) {
      console.error("Reminders could not be checked", error);
    } finally {
      busy = false;
    }
  }, 60_000);
}
