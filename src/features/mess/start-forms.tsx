"use client";

import { useRouter } from "next/navigation";
import { useActionState, useTransition } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { acceptInviteAction, createMessAction, removeInviteAction, type FormState } from "./actions";
import type { MyInvite } from "./service";

export function InviteCard({ invite }: { invite: MyInvite }) {
  const [error, accept, pending] = useActionState(acceptInviteAction, null);
  return (
    <li className="space-y-3 py-5">
      <p className="text-lg">
        <strong className="block text-2xl leading-tight break-words">{invite.messName}</strong>
        {invite.managerName} invited you
      </p>
      <FormError>{error}</FormError>
      <form action={accept} className="flex gap-3">
        <input type="hidden" name="inviteId" value={invite.id} />
        <button className={`${button.primary} flex-1`} disabled={pending}>
          {pending ? "Joining…" : "Join"}
        </button>
        <button className={button.quiet} formAction={removeInviteAction} disabled={pending}>
          Decline
        </button>
      </form>
    </li>
  );
}

export function CheckInvites() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      className={`${button.quiet} w-full`}
      disabled={pending}
      onClick={() => start(() => router.refresh())}
    >
      {pending ? "Checking…" : "Check for invites"}
    </button>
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
        hint="You'll be its manager and can invite the others."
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
