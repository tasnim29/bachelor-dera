"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { DialogButton } from "@/components/ui/dialog-button";
import { FormError } from "@/components/ui/field";
import { Avatar } from "@/features/profile/avatar";
import { useT } from "@/lib/i18n/client";
import { changeDutyAction, makeScheduleAction } from "./actions";
import type { Duty } from "./duties";
import { Choice, FormFooter, PeoplePicker, useSave } from "./form-parts";
import type { Person } from "./service";

type MakeProps = { month: string; people: Person[]; days: number; replacing: boolean; fromToday: boolean };

export function MakeScheduleDialog({ className, ...props }: MakeProps & { className: string }) {
  const t = useT();
  const name = t.date(`${props.month}-01`, { month: "long" });
  return (
    <DialogButton
      label={props.replacing ? t("Make again") : t("Make schedule")}
      title={t("Share out {month}'s bazar", { month: name })}
      className={className}
    >
      {(close) => <MakeForm {...props} close={close} />}
    </DialogButton>
  );
}

function MakeForm({ month, people, days, replacing, fromToday, close }: MakeProps & { close: () => void }) {
  const t = useT();
  const { error, pending, save } = useSave(close);
  const [chosen, setChosen] = useState(() => people.map((p) => p.id));
  const [inARow, setInARow] = useState(1);
  const each = chosen.length ? Math.floor(days / chosen.length) : 0;
  const even = chosen.length > 0 && days % chosen.length === 0;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save(() => makeScheduleAction({ month, memberIds: chosen, inARow }));
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset>
        <legend className="mb-2 font-bold">{t("Who takes turns?")}</legend>
        <PeoplePicker people={people} chosen={chosen} onChange={setChosen} />
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-bold">{t("Days in a row for each person")}</legend>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 5].map((n) => (
            <Choice key={n} name="inARow" value={String(n)} checked={inARow === n} onChoose={() => setInARow(n)}>
              {t.number(n)}
            </Choice>
          ))}
        </div>
      </fieldset>
      <FormFooter error={error} pending={pending} save={save} submit={replacing ? t("Replace schedule") : t("Make schedule")}>
        <p aria-live="polite" className="font-bold">
          {chosen.length
            ? t(fromToday ? "{days} days left: {each} each" : "{days} days: {each} each", {
                days,
                each: even
                  ? t(each === 1 ? "{count} day" : "{count} days", { count: each })
                  : t("{low} or {high} days", { low: each, high: each + 1 }),
              })
            : t("Choose who takes turns.")}
        </p>
        {replacing && (
          <p className="text-sm text-muted">
            {t(fromToday ? "This replaces the schedule from today on, including any swaps." : "This replaces the schedule, including any swaps.")}
          </p>
        )}
      </FormFooter>
    </form>
  );
}

type SwapProps = { duty: Duty; people: Person[]; label: ReactNode; ariaLabel: string; className: string };

/** A day in the calendar that the manager can give to someone else. */
export function SwapDialog({ duty, people, label, ariaLabel, className }: SwapProps) {
  const t = useT();
  return (
    <DialogButton
      label={label}
      ariaLabel={ariaLabel}
      title={t.date(duty.date, { weekday: "long", day: "numeric", month: "long" })}
      className={className}
    >
      {(close) => <SwapForm duty={duty} people={people} close={close} />}
    </DialogButton>
  );
}

function SwapForm({ duty, people, close }: { duty: Duty; people: Person[]; close: () => void }) {
  const t = useT();
  const { error, pending, save } = useSave(close);
  return (
    <div className="space-y-3 pb-5">
      <p className="text-muted">{t("Who does the bazar this day?")}</p>
      <ul className="space-y-2">
        {people.map((person) => {
          const current = person.id === duty.membershipId;
          return (
            <li key={person.id}>
              <button
                type="button"
                disabled={pending}
                aria-pressed={current}
                onClick={() => save(() => changeDutyAction({ date: duty.date, membershipId: person.id }))}
                className={`flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-control px-3 text-left font-bold transition active:scale-98 disabled:cursor-wait ${current ? "bg-peach" : "bg-raised hover:bg-lemon"}`}
              >
                <Avatar name={person.name} image={person.image} className="size-10 text-lg" />
                <span className="min-w-0 flex-1 truncate">{person.isYou ? t("You") : person.name}</span>
                {current && <span className="text-sm">{t("Now")}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <FormError>{error}</FormError>
    </div>
  );
}
