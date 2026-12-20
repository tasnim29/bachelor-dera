"use client";

import { useActionState } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { createMessAction, joinAction, type FormState } from "./actions";
import type { MessListing } from "./service";

export function MessRow({ mess }: { mess: MessListing }) {
  const [error, join, pending] = useActionState(joinAction, null);
  return (
    <li className="py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 leading-snug">
          <p className="text-xl font-semibold break-words">{mess.name}</p>
          <p className="break-words text-muted">
            Manager @{mess.manager}, {mess.members} {mess.members === 1 ? "member" : "members"}
          </p>
        </div>
        <form action={join}>
          <input type="hidden" name="messId" value={mess.id} />
          <button className={button.primary} disabled={pending} aria-label={`Join ${mess.name}`}>
            {pending ? "Asking…" : "Join"}
          </button>
        </form>
      </div>
      <FormError>{error}</FormError>
    </li>
  );
}

export function CreateMessForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createMessAction, {
    error: null,
    value: "",
  });
  return (
    <form action={action} className="space-y-4">
      <Field
        label="Mess name"
        name="messName"
        defaultValue={state.value}
        hint="You'll be its manager and accept the others."
        autoComplete="off"
        minLength={2}
        maxLength={40}
        required
      />
      <FormError>{state.error}</FormError>
      <button className={`${button.quiet} w-full sm:w-auto`} disabled={pending}>
        {pending ? "Creating…" : "Create mess"}
      </button>
    </form>
  );
}
