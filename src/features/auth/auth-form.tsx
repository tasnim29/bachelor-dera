"use client";

import { useState, type FormEvent } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { authClient } from "./client";
import { tryAuth } from "./problems";
import { parseUsername, USERNAME_MAX, USERNAME_RULE } from "./username";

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
    const problem = await tryAuth(t, () =>
      username ? authClient.signUp.email({ name, username, email, password }) : authClient.signIn.email({ email, password }),
    );
    if (!problem) {
      // A full page load, so nothing from before the login stays in memory.
      window.location.assign("/");
      return;
    }
    setError(problem);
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
