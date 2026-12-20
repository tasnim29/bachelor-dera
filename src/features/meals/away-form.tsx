"use client";

import { useActionState } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { setRangeAction, type RangeState } from "./actions";

const START: RangeState = { error: null, done: null };
type Period = { from: string; to: string; text: string };
type Props = { today: string; last: string; away: Period[] };

export function AwayForm({ today, last, away }: Props) {
  const [state, action, pending] = useActionState(setRangeAction, START);
  return (
    <div>
      <form action={action} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First day" name="from" type="date" min={today} max={last} required />
          <Field label="Last day" name="to" type="date" min={today} max={last} required />
        </div>
        <button name="eating" value="no" className={`${button.quiet} w-full`} disabled={pending}>
          {pending ? "Saving…" : "Turn my meals off"}
        </button>
      </form>
      <div className="mt-3">
        <FormError>{state.error}</FormError>
        <p role="status" className="text-sm font-medium text-accent empty:hidden">
          {state.done}
        </p>
      </div>
      {away.length > 0 && (
        <ul aria-label="Days with no meals" className="mt-4 divide-y divide-line border-t border-line">
          {away.map(({ from, to, text }) => (
            <li key={from} className="flex items-center justify-between gap-3 py-2">
              <span>
                Off <strong className="font-semibold">{text}</strong>
              </span>
              <form action={action}>
                <input type="hidden" name="from" value={from} />
                <input type="hidden" name="to" value={to} />
                <button
                  name="eating"
                  value="yes"
                  disabled={pending}
                  aria-label={`Turn meals back on, ${text}`}
                  className="min-h-11 cursor-pointer px-1 font-semibold text-accent underline underline-offset-4"
                >
                  Turn on
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
