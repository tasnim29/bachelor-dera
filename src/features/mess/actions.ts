"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { isDate } from "@/lib/dates";
import { getActionT } from "@/lib/i18n/action";
import { messages, messName, uuid } from "./inputs";
import { leaveMess, removeMember } from "./leaving";
import {
  answerRequest,
  cancelMyRequest,
  createMess,
  handOverManager,
  requestToJoin,
} from "./service";

export type FormState = { error: string | null; value: string };

export async function createMessAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const t = await getActionT();
  const value = String(form.get("messName") ?? "");
  const name = messName.safeParse(value);
  if (!name.success) return { error: t("Use 2 to 40 characters for the name."), value };

  const result = await createMess(db, user.id, name.data);
  if (!result.ok) return { error: t(messages[result.error]), value };
  // The same page now shows the new mess.
  refresh();
  return { error: null, value: "" };
}

export async function joinAction(_: string | null, form: FormData): Promise<string | null> {
  const user = await requireUser();
  const t = await getActionT();
  const id = uuid.safeParse(form.get("messId"));
  if (!id.success) return t(messages["mess-not-found"]);
  const result = await requestToJoin(db, user.id, id.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function cancelRequestAction(): Promise<void> {
  const user = await requireUser();
  await cancelMyRequest(db, user.id);
  refresh();
}

export async function answerRequestAction(_: string | null, form: FormData): Promise<string | null> {
  const user = await requireUser();
  const t = await getActionT();
  const id = uuid.safeParse(form.get("requestId"));
  if (!id.success) return t(messages["request-gone"]);
  const result = await answerRequest(db, user.id, id.data, form.get("answer") === "accept");
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function handOverManagerAction(_: string | null, form: FormData): Promise<string | null> {
  const user = await requireUser();
  const t = await getActionT();
  const id = uuid.safeParse(form.get("membershipId"));
  if (!id.success) return t(messages["member-gone"]);
  const result = await handOverManager(db, user.id, id.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function removeMemberAction(_: string | null, form: FormData): Promise<string | null> {
  const user = await requireUser();
  const t = await getActionT();
  const id = uuid.safeParse(form.get("membershipId"));
  if (!id.success) return t(messages["member-gone"]);
  const lastDay = z.string().refine(isDate).safeParse(form.get("lastDay"));
  if (!lastDay.success) return t(messages["bad-last-day"]);
  const result = await removeMember(db, user.id, id.data, lastDay.data);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}

export async function leaveMessAction(): Promise<string | null> {
  const user = await requireUser();
  const t = await getActionT();
  const result = await leaveMess(db, user.id);
  refresh();
  return result.ok ? null : t(messages[result.error]);
}
