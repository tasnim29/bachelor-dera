// Checks for mess input. Shared by the server actions and the API for the mobile app.
import { z } from "zod";
import type { Plain } from "@/lib/i18n";
import type { MessError } from "./service";

export const messages: Record<MessError, Plain> = {
  "already-in-mess": "You're already in a mess. Refresh this page to open it.",
  "already-waiting": "You're already waiting for a mess. Cancel that first.",
  "bad-last-day": "Pick a day between when they joined and today. It can't be before last month.",
  "hand-over-first": "Make someone else the manager first.",
  "member-gone": "They're not in this mess any more.",
  "mess-not-found": "This mess doesn't exist any more.",
  "money-after": "They have bazar, a bill or a deposit after that day. Pick a later day, or change that entry first.",
  "not-manager": "Only the manager can do this.",
  "request-gone": "They cancelled, or someone already answered.",
};

export const messName = z.string().trim().min(2).max(40);
export const uuid = z.uuid();

