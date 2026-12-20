"use client";

import { useActionState } from "react";
import { button, textLink } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { setRangeAction, type RangeState } from "./actions";

const START: RangeState = { error: null, done: null };
type Period = { from: string; to: string; text: string };
type Props = { today: string; last: string; away: Period[] };

export function AwayForm({ today, last, away }: Props) {
  const t = useT();
  const [state, action, pending] = useActionState(setRangeAction, START);
  return (
    <div>
      <form action={action} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("First day")} name="from" type="date" min={today} max={last} required />
          <Field label={t("Last day")} name="to" type="date" min={today} max={last} required />
        </div>
        <button name="eating" value="no" className={`${button.quiet} w-full`} disabled={pending}>
          {pending ? t("Saving…") : t("Turn my meals off")}
        </button>
      </form>
      <div className="mt-3">
        <FormError>{state.error}</FormError>
        <p role="status" className="font-bold text-lemon-deep empty:hidden">
          {state.done}
        </p>
      </div>
      {away.length > 0 && (
        <ul aria-label={t("Days with no meals")} className="mt-4 divide-y-2 divide-lemon-deep/15">
          {away.map(({ from, to, text }) => (
            <li key={from} className="flex items-center justify-between gap-3 py-2">
              <span>
                {t.rich("Off {days}", { days: <strong className="font-extrabold">{text}</strong> })}
              </span>
              <form action={action}>
                <input type="hidden" name="from" value={from} />
                <input type="hidden" name="to" value={to} />
                <button
                  name="eating"
                  value="yes"
                  disabled={pending}
                  aria-label={t("Turn meals back on, {days}", { days: text })}
                  className={textLink}
                >
                  {t("Turn on")}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
