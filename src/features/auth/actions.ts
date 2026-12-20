"use server";

import { db } from "@/db";
import { getActionT } from "@/lib/i18n/action";
import { deleteAccount } from "./delete-account";
import { getLogin, requireUser } from "./session";

/** Returns what went wrong, or null once the account is gone. The form logs in again just before, to check the password. */
export async function deleteAccountAction(): Promise<string | null> {
  const user = await requireUser();
  const t = await getActionT();
  const login = await getLogin();
  if (!login || Date.now() - login.at.getTime() > 5 * 60_000) return t("Write your password again.");
  const result = await deleteAccount(db, user.id);
  return result === "in-mess" ? t("Leave your mess first, then delete your account.") : null;
}
