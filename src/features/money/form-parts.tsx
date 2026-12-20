"use client";

import { useState, useTransition, type ReactNode } from "react";
import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { Avatar } from "@/features/profile/avatar";
import { useT } from "@/lib/i18n/client";
import { deleteEntryAction } from "./actions";
import type { Person } from "./service";

/** Runs a save, closing the dialog when it works and showing the problem when it doesn't. */
export function useSave(close: () => void) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  function save(job: () => Promise<string | null>) {
    setError(null);
    startTransition(async () => {
      try {
        const problem = await job();
        if (problem) setError(problem);
        else close();
      } catch {
        setError(t("That didn't save. Check your internet and try again."));
      }
    });
  }
  return { error, pending, save };
}

type ChoiceProps = { name: string; value: string; checked: boolean; onChoose: () => void; children: ReactNode };

/** One of a few options, shown as a tile. */
export function Choice({ name, value, checked, onChoose, children }: ChoiceProps) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-control border-2 border-line px-3 py-2 text-center leading-tight font-bold transition active:scale-95 has-checked:border-accent has-checked:bg-peach has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
      <input type="radio" name={name} value={value} checked={checked} onChange={onChoose} className="sr-only" />
      {children}
    </label>
  );
}

type PickerProps = { people: Person[]; chosen: string[]; onChange: (ids: string[]) => void };

/** Tick the people something is shared between. */
export function PeoplePicker({ people, chosen, onChange }: PickerProps) {
  const t = useT();
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {people.map((p) => {
        const on = chosen.includes(p.id);
        return (
          <label
            key={p.id}
            className={`flex min-h-12 min-w-0 cursor-pointer items-center gap-2.5 rounded-control px-2.5 py-1.5 font-bold transition ${on ? "bg-leaf" : "bg-raised text-muted"}`}
          >
            <input
              type="checkbox"
              checked={on}
              onChange={() => onChange(on ? chosen.filter((id) => id !== p.id) : [...chosen, p.id])}
              className="size-5 shrink-0 accent-leaf-deep"
            />
            <Avatar name={p.name} image={p.image} className="size-9 text-base" />
            <span className="truncate">{p.isYou ? t("You") : p.name}</span>
          </label>
        );
      })}
    </div>
  );
}

type FooterProps = {
  error: string | null;
  pending: boolean;
  save: (job: () => Promise<string | null>) => void;
  submit: string;
  /** Set when editing, so the entry can also be deleted. */
  entry?: { kind: "trip" | "deposit" | "bill"; id: string };
  children?: ReactNode;
};

/** Stays in view at the bottom of the dialog, so a problem is never hidden below the form. */
export function FormFooter({ error, pending, save, submit, entry, children }: FooterProps) {
  const t = useT();
  const [sure, setSure] = useState(false);
  return (
    <div className="sticky bottom-0 space-y-3 border-t-2 border-line bg-surface pt-3 pb-5">
      {children}
      <FormError>{error}</FormError>
      <div className="flex flex-wrap gap-3">
        <button className={`${button.primary} flex-1`} disabled={pending}>
          {pending ? t("Saving…") : submit}
        </button>
        {entry && (
          <button
            type="button"
            disabled={pending}
            className={`${button.quiet} text-danger`}
            onClick={() => (sure ? save(() => deleteEntryAction(entry.kind, entry.id)) : setSure(true))}
          >
            <span aria-live="polite">{sure ? t("Yes, delete it") : t("Delete")}</span>
          </button>
        )}
      </div>
    </div>
  );
}
