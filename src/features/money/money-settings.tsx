"use client";

import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { saveMoneySettingsAction } from "./actions";
import { useSave } from "./form-parts";
import type { MoneySettings as Settings } from "./service";

const choices = [
  {
    key: "usesBills",
    title: "Rent and bills",
    text: "Add rent, electricity, gas and Wi-Fi to what everyone pays. They never change the meal rate.",
  },
  {
    key: "usesDeposits",
    title: "Deposits",
    text: "For a mess that takes money from everyone first and spends from that.",
  },
] as const;

/** For the manager: what the hisab covers besides meals. */
export function MoneySettings({ settings }: { settings: Settings }) {
  const { error, pending, save } = useSave(() => {});
  return (
    <section aria-labelledby="settings-title" className="card bg-surface p-4 sm:p-6">
      <h2 id="settings-title" className="text-xl font-bold">
        Also keep track of
      </h2>
      <ul className="divide-y-2 divide-line">
        {choices.map(({ key, title, text }) => (
          <li key={key} className="flex items-center gap-4 py-3">
            <div className="min-w-0 flex-1">
              <h3 className="font-bold">{title}</h3>
              <p className="text-sm text-muted">{text}</p>
            </div>
            <button
              type="button"
              aria-label={`${title}: turn ${settings[key] ? "off" : "on"}`}
              disabled={pending}
              onClick={() => save(() => saveMoneySettingsAction({ [key]: !settings[key] }))}
              className={`${button.quiet} shrink-0`}
            >
              {settings[key] ? "Turn off" : "Turn on"}
            </button>
          </li>
        ))}
      </ul>
      <FormError>{error}</FormError>
    </section>
  );
}
