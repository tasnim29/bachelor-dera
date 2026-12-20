"use client";

import { useState, type FormEvent } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import type { Plain } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { authClient } from "./client";
import { parseUsername, USERNAME_MAX, USERNAME_RULE } from "./username";

const messages: Record<string, Plain> = {
  USERNAME_IS_ALREADY_TAKEN: "Someone already has that username. Try a funnier one.",
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check both and try again.",
  USER_ALREADY_EXISTS: "This email already has an account. Log in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email already has an account. Log in instead.",
  INVALID_EMAIL: "That doesn't look like an email address.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters for your password.",
  PASSWORD_TOO_LONG: "That password is too long. Use up to 128 characters.",
};

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const signup = mode === "signup";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    const name = String(data.get("name") ?? "").trim();
    if (signup && !name) return setError(t("Write your name so your mess knows who you are."));

    const username = parseUsername(String(data.get("username") ?? ""));
    if (signup && !username) return setError(t("For the username, use {rule}.", { rule: t(USERNAME_RULE) }));

    setPending(true);
    setError(null);
    try {
      const result = username
        ? await authClient.signUp.email({ name, username, email, password })
        : await authClient.signIn.email({ email, password });
      if (!result.error) {
        // A full page load, so nothing from before the login stays in memory.
        window.location.assign("/");
        return;
      }
      const { code, status } = result.error;
      setError(
        status === 429
          ? t("Too many tries. Wait a minute, then try again.")
          : t(messages[code ?? ""] ?? "Something went wrong on our side. Try again in a moment."),
      );
    } catch {
      setError(t("Couldn't reach the app. Check your internet and try again."));
    }
    setPending(false);
  }

  // method="post" keeps the password out of the address bar if JavaScript hasn't loaded.
  return (
    <form method="post" onSubmit={submit} className="space-y-5">
      {signup && (
        <>
          <Field label={t("Your name")} name="name" autoComplete="name" maxLength={60} required />
          <Field
            label={t("Username")}
            name="username"
            placeholder="ghum_pagol"
            hint={t("Make it funny. {rule}", { rule: t(USERNAME_RULE) })}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={USERNAME_MAX + 1}
            required
          />
        </>
      )}
      <Field label={t("Email")} name="email" type="email" autoComplete="email" required />
      <Field
        label={t("Password")}
        name="password"
        type="password"
        autoComplete={signup ? "new-password" : "current-password"}
        minLength={signup ? 8 : undefined}
        maxLength={128}
        hint={signup ? t("At least 8 characters") : undefined}
        required
      />
      <FormError>{error}</FormError>
      <button className={`${button.primary} w-full`} disabled={pending}>
        {signup ? (pending ? t("Creating account…") : t("Create account")) : pending ? t("Logging in…") : t("Log in")}
      </button>
    </form>
  );
}
