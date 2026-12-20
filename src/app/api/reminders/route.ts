import { timingSafeEqual } from "node:crypto";
import { db } from "@/db";
import { env } from "@/env";
import { sendPush } from "@/features/reminders/push";
import { sendDue } from "@/features/reminders/service";

/** For hosts without a server that stays on: their scheduler calls this at reminder times (see vercel.json). */
export async function GET(request: Request) {
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  if (!env.CRON_SECRET || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response(null, { status: 401 });
  }
  return Response.json({ sent: await sendDue(db, sendPush) });
}
