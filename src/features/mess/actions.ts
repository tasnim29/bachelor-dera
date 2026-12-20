"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { parseUsername, USERNAME_RULE } from "@/features/auth/username";
import { acceptInvite, createMess, inviteByUsername, removeInvite, type MessError } from "./service";

export type FormState = { error: string | null; value: string; done?: string };

const messages: Record<MessError, string> = {
  "already-in-mess": "You're already in a mess. Refresh this page to open it.",
  "not-manager": "Only the manager can invite people.",
  "user-not-found": "Nobody has this username. Ask them to check it on their screen.",
  "already-member": "They're already in your mess.",
  "in-another-mess": "They're in another mess right now, so they can't join yours.",
  "already-invited": "You've already invited them. They need to accept it.",
  "invite-gone": "This invite was cancelled. Ask your manager to send it again.",
};

const messName = z.string().trim().min(2).max(40);
const inviteId = z.uuid();

export async function createMessAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const value = String(form.get("messName") ?? "");
  const name = messName.safeParse(value);
  if (!name.success) return { error: "Use 2 to 40 characters for the name.", value };

  const result = await createMess(db, user.id, name.data);
  if (!result.ok) return { error: messages[result.error], value };
  redirect("/home");
}

export async function inviteAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const value = String(form.get("invitee") ?? "");
  const username = parseUsername(value);
  if (!username) return { error: `A username has ${USERNAME_RULE}.`, value };

  const result = await inviteByUsername(db, user.id, username);
  if (!result.ok) return { error: messages[result.error], value };
  refresh();
  return {
    error: null,
    value: "",
    done: `Invited ${result.name}. They can join from their own screen.`,
  };
}

export async function acceptInviteAction(_: string | null, form: FormData): Promise<string | null> {
  const user = await requireUser();
  const id = inviteId.safeParse(form.get("inviteId"));
  if (!id.success) return messages["invite-gone"];
  const result = await acceptInvite(db, user.id, id.data);
  if (!result.ok) return messages[result.error];
  redirect("/home");
}

export async function removeInviteAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const id = inviteId.safeParse(form.get("inviteId"));
  if (id.success) await removeInvite(db, user.id, id.data);
  refresh();
}
