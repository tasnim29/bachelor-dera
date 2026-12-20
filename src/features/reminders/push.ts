import "server-only";
import { sendNotification, WebPushError } from "web-push";
import { env } from "@/env";
import type { Send } from "./service";

const keys =
  env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY
    ? {
        // Push services ask who is sending. This must be an https address or an email.
        subject: env.BETTER_AUTH_URL.startsWith("https:") ? env.BETTER_AUTH_URL : "https://example.com",
        publicKey: env.VAPID_PUBLIC_KEY,
        privateKey: env.VAPID_PRIVATE_KEY,
      }
    : null;

/** What browsers need to turn reminders on. Null when this server has no keys, so reminders are unavailable. */
export const publicKey = keys?.publicKey ?? null;

export const sendPush: Send = async ({ endpoint, p256dh, auth }, message) => {
  if (!keys) return "failed";
  try {
    await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), {
      vapidDetails: keys,
      // A phone that stays off longer than an hour doesn't need the reminder any more.
      TTL: 60 * 60,
      urgency: "high",
      timeout: 10_000,
    });
    return "sent";
  } catch (error) {
    const status = error instanceof WebPushError ? error.statusCode : null;
    if (status === 404 || status === 410) return "gone";
    console.error("A reminder could not be sent", status ?? error);
    return "failed";
  }
};
