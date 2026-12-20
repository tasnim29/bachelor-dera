import { db } from "@/db";
import { sendPush } from "@/features/reminders/push";
import { sendDue } from "@/features/reminders/service";
import { isFromScheduler } from "@/lib/scheduler";

/** For hosts without a server that stays on: their scheduler calls this at reminder times. */
export async function GET(request: Request) {
  if (!isFromScheduler(request)) return new Response(null, { status: 401 });
  return Response.json({ sent: await sendDue(db, sendPush) });
}
