"use client";

import { useState, useTransition } from "react";
import { button, textLink } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import type { Plain } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { saveReminderSettingsAction, sendTestAction } from "./actions";
import type { Settings } from "./service";
import { useDevice, type DeviceState } from "./use-device";

const help: Partial<Record<DeviceState, Plain>> = {
  unsupported: "This browser can't show reminders. Try Chrome, Edge or Firefox.",
  install:
    "On an iPhone or iPad, tap the Share button, then Add to Home Screen. Open the app from there and turn reminders on.",
  blocked:
    "Notifications are blocked for this site. Tap the icon next to the address at the top, allow notifications, then reload this page.",
  off: "Your phone or computer can tell you, with a sound, even when the app is closed.",
  on: "Reminders are on for this device.",
};

const choices = [
  { key: "meals", title: "Meals", text: "10 in the morning for lunch, 7 in the evening for dinner" },
  { key: "bazar", title: "My bazar day", text: "7 the evening before, and 8 that morning" },
] as const;

/** On the profile: turn reminders on for this device, and choose which ones. */
export function ReminderPanel({ publicKey, settings }: { publicKey: string; settings: Settings }) {
  const t = useT();
  const { state, problem, pending, turnOn, turnOff, endpoint } = useDevice(publicKey);
  const [test, setTest] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [failed, setFailed] = useState(false);

  async function sendTest() {
    setTest(t("Sending…"));
    const address = await endpoint();
    const sent = address && (await sendTestAction(address).catch(() => false));
    setTest(sent ? t("Sent. Nothing appeared? Check that your device isn't on Do not disturb.") : t("The test didn't go through. Turn reminders off and on again."));
  }

  function choose(change: Partial<Settings>) {
    startSaving(async () => {
      setFailed(!(await saveReminderSettingsAction(change).catch(() => false)));
    });
  }

  return (
    <div className="space-y-4">
      <p aria-live="polite" className="text-muted">
        {t(help[state] ?? "Checking this device…")}
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {state === "off" && (
          <button type="button" onClick={turnOn} disabled={pending} className={button.primary}>
            {pending ? t("Turning on…") : t("Turn on reminders")}
          </button>
        )}
        {state === "on" && (
          <>
            <button type="button" onClick={sendTest} disabled={pending} className={button.primary}>
              {t("Send a test")}
            </button>
            <button type="button" onClick={turnOff} disabled={pending} className={textLink}>
              {t("Turn off on this device")}
            </button>
          </>
        )}
      </div>
      <FormError>{problem}</FormError>
      {state === "on" && test && <p role="status">{test}</p>}

      <fieldset disabled={saving}>
        <legend className="font-bold">{t("Remind me about")}</legend>
        <ul className="mt-2 grid gap-3 sm:grid-cols-2">
          {choices.map(({ key, title, text }) => (
            <li key={key}>
              <label className="flex h-full cursor-pointer items-start gap-3 rounded-control bg-raised p-4 transition-colors has-checked:bg-leaf has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(e) => choose({ [key]: e.target.checked })}
                  className="mt-0.5 size-5 shrink-0 accent-leaf-deep outline-none"
                />
                <span>
                  <span className="block leading-tight font-bold">{t(title)}</span>
                  <span className="text-sm">{t(text)}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <FormError>{failed ? t("That didn't save. Try again.") : null}</FormError>
      <p className="text-sm text-muted">{t("A reminder never changes anything. Your meals count unless you cancel them.")}</p>
    </div>
  );
}
