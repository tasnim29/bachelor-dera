"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import {
  answerRequest,
  cancelMyRequest,
  createMess,
  requestToJoin,
  type MessError,
} from "./service";

export type FormState = { error: string | null; value: string };

const messages: Record<MessError, string> = {
  "already-in-mess": "You're already in a mess. Refresh this page to open it.",
  "already-waiting": "You're already waiting for a mess. Cancel that first.",
  "mess-not-found": "This mess doesn't exist any more.",
  "not-manager": "Only the manager can do this.",
  "request-gone": "They cancelled, or someone already answered.",
};

const messName = z.string().trim().min(2).max(40);
const uuid = z.uuid();

export async function createMessAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const value = String(form.get("messName") ?? "");
  const name = messName.safeParse(value);
  if (!name.success) return { error: "Use 2 to 40 characters for the name.", value };

  const result = await createMess(db, user.id, name.data);
  if (!result.ok) return { error: messages[result.error], value };
  redirect("/home");
}

export async function joinAction(_: string | null, form: FormData): Promise<string | null> {
  const user = await requireUser();
  const id = uuid.safeParse(form.get("messId"));
  if (!id.success) return messages["mess-not-found"];
  const result = await requestToJoin(db, user.id, id.data);
  refresh();
  return result.ok ? null : messages[result.error];
}

export async function cancelRequestAction(): Promise<void> {
  const user = await requireUser();
  await cancelMyRequest(db, user.id);
  refresh();
}

export async function answerRequestAction(_: string | null, form: FormData): Promise<string | null> {
  const user = await requireUser();
  const id = uuid.safeParse(form.get("requestId"));
  if (!id.success) return messages["request-gone"];
  const result = await answerRequest(db, user.id, id.data, form.get("answer") === "accept");
  refresh();
  return result.ok ? null : messages[result.error];
}
