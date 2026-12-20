"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { button, textLink } from "@/components/ui/button";
import { DialogButton } from "@/components/ui/dialog-button";
import { Field, FormError } from "@/components/ui/field";
import { forgetDevice } from "@/features/reminders/use-device";
import { useT } from "@/lib/i18n/client";
import { deleteAccountAction } from "./actions";
import { authClient } from "./client";
import { tryAuth } from "./problems";

export function DeleteAccountButton({ email, inMess }: { email: string; inMess: boolean }) {
  const t = useT();
  return (
    <DialogButton
      label={t("Delete my account")}
      className="min-h-11 cursor-pointer px-3 font-bold text-danger decoration-2 underline-offset-4 hover:underline"
      title={t("Delete your account?")}
    >
      {(close) =>
        inMess ? (
          <div className="space-y-4 pb-5">
            <p>{t("You're still in a mess. Leave it on the home page first, then come back here.")}</p>
            <Link href="/" className={textLink}>
              {t("Go to my mess")}
            </Link>
          </div>
        ) : (
          <DeleteForm email={email} close={close} />
        )
      }
    </DialogButton>
  );
}

function DeleteForm({ email, close }: { email: string; close: () => void }) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setPending(true);
    setError(null);
    // Logging in again checks the password, with the same limit on tries.
    const problem =
      (await tryAuth(t, () => authClient.signIn.email({ email, password }))) ??
      (await deleteAccountAction().catch(() => t("That didn't work. Check your internet and try again.")));
    if (problem) {
      setError(problem);
      setPending(false);
      return;
    }
    await forgetDevice().catch(() => {});
    await authClient.signOut().catch(() => {});
    window.location.assign("/");
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-4 pb-5">
      <ul className="list-disc space-y-1 pl-5">
        <li>{t("Your login, email, username, picture and reminders are deleted. This can't be undone.")}</li>
        <li>{t("If you lived in a mess, your name stays in its old months, so your messmates' hisab stays right.")}</li>
      </ul>
      <Field label={t("Password")} name="password" type="password" autoComplete="current-password" maxLength={128} required />
      <FormError>{error}</FormError>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className={button.quiet} onClick={close}>
          {t("Cancel")}
        </button>
        <button className={button.primary} disabled={pending}>
          {pending ? t("Deleting…") : t("Delete my account")}
        </button>
      </div>
    </form>
  );
}
