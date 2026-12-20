"use client";

import { useActionState } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { USERNAME_MAX } from "@/features/auth/username";
import { inviteAction, type FormState } from "./actions";

export function InviteForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteAction, {
    error: null,
    value: "",
  });
  return (
    <form action={action} className="space-y-4">
      <Field
        label="Their username"
        name="invitee"
        defaultValue={state.value}
        placeholder="@ghum_pagol"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={USERNAME_MAX + 1}
        required
      />
      <FormError>{state.error}</FormError>
      <p role="status" className="font-semibold text-peacock empty:hidden">
        {state.done}
      </p>
      <button className={`${button.primary} w-full sm:w-auto`} disabled={pending}>
        {pending ? "Inviting…" : "Invite"}
      </button>
    </form>
  );
}
