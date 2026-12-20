"use client";

import { useActionState } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { createMessAction, joinMessAction, type FormState } from "./actions";

const empty: FormState = { error: null, value: "" };

export function JoinMessForm() {
  const [state, action, pending] = useActionState(joinMessAction, empty);
  return (
    <form action={action} className="space-y-4">
      <Field
        label="Join code"
        name="joinCode"
        defaultValue={state.value}
        hint="Your manager can see it on their home screen."
        placeholder="ABCD-2345"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={20}
        className="font-semibold tracking-widest uppercase placeholder:font-normal placeholder:text-muted/70"
        required
      />
      <FormError>{state.error}</FormError>
      <button className={`${button.primary} w-full`} disabled={pending}>
        {pending ? "Joining…" : "Join mess"}
      </button>
    </form>
  );
}

export function CreateMessForm() {
  const [state, action, pending] = useActionState(createMessAction, empty);
  return (
    <form action={action} className="space-y-4">
      <Field
        label="Mess name"
        name="messName"
        defaultValue={state.value}
        hint="You'll be its manager, and you'll get a code to share."
        autoComplete="off"
        minLength={2}
        maxLength={40}
        required
      />
      <FormError>{state.error}</FormError>
      <button className={`${button.quiet} w-full`} disabled={pending}>
        {pending ? "Creating…" : "Create mess"}
      </button>
    </form>
  );
}
