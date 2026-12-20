"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { button, textLink } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { authClient } from "./client";
import { tryAuth } from "./problems";

function Done({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" className="space-y-3 rounded-control bg-leaf p-5">
      <p className="text-xl font-bold">{title}</p>
      {children}
    </div>
  );
}

/** Asks for a link by email. The answer is the same whether or not the email has an account. */
export function ForgotForm() {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError(null);
    const problem = await tryAuth(t, () => authClient.requestPasswordReset({ email }));
    setPending(false);
    if (problem) setError(problem);
    else setSentTo(email);
  }

  if (sentTo) {
    return (
      <Done title={t("Check your email")}>
        <p className="break-words">
          {t("If {email} has an account, a link is on its way. It works once, for 1 hour. Look in spam too.", { email: sentTo })}
        </p>
        <button type="button" className={textLink} onClick={() => setSentTo(null)}>
          {t("Try again")}
        </button>
      </Done>
    );
  }
  return (
    <form method="post" onSubmit={submit} className="space-y-5">
      <Field label={t("Email")} name="email" type="email" autoComplete="email" required />
      <FormError>{error}</FormError>
      <button className={`${button.primary} w-full`} disabled={pending}>
        {pending ? t("Sending…") : t("Send me a link")}
      </button>
    </form>
  );
}

/** Opened from the email. The secret from the link is after the # in the address. */
export function ResetForm() {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newPassword = String(new FormData(event.currentTarget).get("password"));
    const token = window.location.hash.slice(1);
    setPending(true);
    setError(null);
    const problem = await tryAuth(t, () => authClient.resetPassword({ newPassword, token }));
    setPending(false);
    if (problem) return setError(problem);
    // The link is used up, so it shouldn't stay in the address.
    window.history.replaceState(null, "", window.location.pathname);
    setDone(true);
  }

  if (done) {
    return (
      <Done title={t("Your new password is saved")}>
        <p>{t("You've been logged out on every device. Log in with the new password.")}</p>
        <Link href="/login" className={button.primary}>
          {t("Log in")}
        </Link>
      </Done>
    );
  }
  return (
    <form method="post" onSubmit={submit} className="space-y-5">
      <Field
        label={t("New password")}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={128}
        hint={t("At least 8 characters")}
        required
      />
      <FormError>{error}</FormError>
      <button className={`${button.primary} w-full`} disabled={pending}>
        {pending ? t("Saving…") : t("Save new password")}
      </button>
      <p className="text-muted">
        {t("Link not working?")}{" "}
        <Link href="/forgot-password" className={textLink}>
          {t("Get a new one")}
        </Link>
      </p>
    </form>
  );
}
