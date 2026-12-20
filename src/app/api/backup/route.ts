import { gzipSync } from "node:zlib";
import { db } from "@/db";
import { env } from "@/env";
import { makeBackup } from "@/features/backup/service";
import { dhakaDate } from "@/lib/dhaka-date";
import { sendEmail } from "@/lib/email";
import { isFromScheduler } from "@/lib/scheduler";

/** Every night, emails a copy of the data to the app's own mailbox. To put one back: scripts/restore-backup.mts */
export async function GET(request: Request) {
  if (!isFromScheduler(request)) return new Response(null, { status: 401 });
  if (!env.SMTP_USER || !env.SMTP_PASSWORD) return new Response("Emails aren't set up", { status: 500 });

  const today = dhakaDate(new Date());
  const file = gzipSync(await makeBackup(db));
  const text = `Everything in the app on ${today}, except passwords and photos. Keep this private.`;
  await sendEmail(env.SMTP_USER, {
    subject: `Bachelor Dera backup ${today}`,
    text,
    html: `<p>${text}</p>`,
    attachments: [{ filename: `bachelor-dera-${today}.json.gz`, content: file }],
  });
  return Response.json({ bytes: file.length });
}
