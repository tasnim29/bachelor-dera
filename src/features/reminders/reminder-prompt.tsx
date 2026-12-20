"use client";

import Link from "next/link";
import { useState } from "react";
import { button, textLink } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { useDevice } from "./use-device";

const KEY = "reminders-not-now";
const dismissed = () => {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};

/** On the home page, once: offers reminders until they're on or the person says no. */
export function ReminderPrompt({ publicKey }: { publicKey: string }) {
  const t = useT();
  const { state, problem, pending, turnOn } = useDevice(publicKey);
  const [hidden, setHidden] = useState(false);
  // Storage is only read once the browser has answered, so the server and the first paint agree.
  if ((state !== "off" && state !== "install") || hidden || dismissed()) return null;

  function notNow() {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Private browsing can block storage. It still hides for this visit.
    }
    setHidden(true);
  }

  return (
    <section aria-labelledby="reminder-title" className="rise card flex flex-wrap items-center gap-x-6 gap-y-3 bg-surface p-4 sm:px-6">
      <div className="min-w-0 flex-1 basis-72">
        <h2 id="reminder-title" className="text-xl leading-tight font-bold">
          {t("Want a reminder?")}
        </h2>
        <p className="text-muted">{t("Before lunch and dinner, and when your bazar day comes up.")}</p>
        <FormError>{problem}</FormError>
      </div>
      <div className="flex flex-wrap items-center gap-x-5">
        {state === "install" ? (
          <Link href="/profile#reminders" className={button.primary}>
            {t("See how")}
          </Link>
        ) : (
          <button type="button" onClick={turnOn} disabled={pending} className={button.primary}>
            {pending ? t("Turning on…") : t("Turn on reminders")}
          </button>
        )}
        <button type="button" onClick={notNow} className={textLink}>
          {t("No thanks")}
        </button>
      </div>
    </section>
  );
}
