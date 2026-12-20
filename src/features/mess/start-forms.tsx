"use client";

import { useActionState } from "react";
import { HouseArt } from "@/components/art/food";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { createMessAction, joinAction, type FormState } from "./actions";
import type { MessListing } from "./service";

/** `order` staggers the entrance. */
export function MessRow({ mess, order }: { mess: MessListing; order: number }) {
  const t = useT();
  const [error, join, pending] = useActionState(joinAction, null);
  return (
    <li className="rise" style={{ "--i": order } as React.CSSProperties}>
      <div className="card lift flex items-center gap-4 bg-surface p-4 sm:px-5">
        <HouseArt className="art size-14 shrink-0" />
        <div className="min-w-0 flex-1 leading-snug">
          <p className="font-display text-xl font-bold break-words">{mess.name}</p>
          <p className="break-words text-muted">
            {t("Manager")} @{mess.manager},{" "}
            {t(mess.members === 1 ? "{count} member" : "{count} members", { count: mess.members })}
          </p>
        </div>
        <form action={join}>
          <input type="hidden" name="messId" value={mess.id} />
          <button className={button.primary} disabled={pending} aria-label={t("Join {name}", { name: mess.name })}>
            {pending ? t("Asking…") : t("Join")}
          </button>
        </form>
      </div>
      <FormError>{error}</FormError>
    </li>
  );
}

export function CreateMessForm() {
  const t = useT();
  const [state, action, pending] = useActionState<FormState, FormData>(createMessAction, {
    error: null,
    value: "",
  });
  return (
    <form action={action} className="space-y-4">
      <Field
        label={t("Mess name")}
        name="messName"
        defaultValue={state.value}
        hint={t("You'll be its manager and accept the others.")}
        autoComplete="off"
        minLength={2}
        maxLength={40}
        required
      />
      <FormError>{state.error}</FormError>
      <button className={`${button.primary} w-full`} disabled={pending}>
        {pending ? t("Creating…") : t("Create mess")}
      </button>
    </form>
  );
}
