"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { parseJoinCode } from "./join-code";
import { createMess, joinMess, type MessError } from "./service";

export type FormState = { error: string | null; value: string };

const messages: Record<MessError, string> = {
  "already-in-mess": "You're already in a mess. Refresh this page to open it.",
  "code-not-found": "No mess has this code. Check it with your manager.",
};

const messName = z.string().trim().min(2).max(40);

export async function createMessAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const value = String(form.get("messName") ?? "");
  const name = messName.safeParse(value);
  if (!name.success) return { error: "Use 2 to 40 characters for the name.", value };

  const result = await createMess(db, user.id, name.data);
  if (!result.ok) return { error: messages[result.error], value };
  redirect("/home");
}

export async function joinMessAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const value = String(form.get("joinCode") ?? "");
  const code = parseJoinCode(value);
  if (!code) return { error: "A code has 8 letters and numbers, like ABCD-2345.", value };

  const result = await joinMess(db, user.id, code);
  if (!result.ok) return { error: messages[result.error], value };
  redirect("/home");
}
