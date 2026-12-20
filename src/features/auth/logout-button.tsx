"use client";

import { useState } from "react";
import { turnOffDevice } from "@/features/reminders/use-device";
import { useT } from "@/lib/i18n/client";
import { authClient } from "./client";

export function LogoutButton() {
  const t = useT();
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function logout() {
    setState("pending");
    // Reminders are personal, so they stop on this device. Logging out still works if that fails.
    await turnOffDevice().catch(() => {});
    const failed = await authClient.signOut().then((r) => Boolean(r.error), () => true);
    if (failed) return setState("failed");
    window.location.assign("/");
  }

  return (
    <button
      onClick={logout}
      disabled={state === "pending"}
      className="min-h-11 cursor-pointer px-3 font-bold decoration-2 underline-offset-4 hover:underline"
    >
      <span aria-live="polite">{state === "failed" ? t("Couldn't log out. Try again") : t("Log out")}</span>
    </button>
  );
}
