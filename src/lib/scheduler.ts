import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/env";

/** Whether a request came from the host's scheduler (see vercel.json) and not from someone who found the address. */
export function isFromScheduler(request: Request): boolean {
  if (!env.CRON_SECRET) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
