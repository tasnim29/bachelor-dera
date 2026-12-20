"use client";

import { useState } from "react";
import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { authClient } from "./client";
import { tryAuth } from "./problems";

/** The person's own email, and a way to confirm it. */
export function EmailPanel({ email, confirmed }: { email: string; confirmed: boolean }) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  async function send() {
    setState("sending");
    setError(null);
    const problem = await tryAuth(t, () => authClient.sendVerificationEmail({ email }));
    setError(problem);
    setState(problem ? "idle" : "sent");
  }

  return (
    <div className="space-y-3">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 font-bold break-all">{email}</span>
        <span className={`rounded-control px-2.5 py-0.5 text-sm font-bold ${confirmed ? "bg-leaf" : "bg-lemon"}`}>
          {confirmed ? t("Confirmed") : t("Not confirmed yet")}
        </span>
      </p>
      {!confirmed && (
        <>
          <p className="text-muted">{t("Confirm it, so you can get back in if you ever forget your password.")}</p>
          <button type="button" onClick={send} disabled={state !== "idle"} className={button.quiet}>
            {state === "sending" ? t("Sending…") : t("Send me the email")}
          </button>
          <p role="status" className="font-bold empty:hidden">
            {state === "sent" && t("Sent. Open the link in it, and look in spam too.")}
          </p>
        </>
      )}
      <FormError>{error}</FormError>
    </div>
  );
}
