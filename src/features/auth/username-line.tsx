"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { authClient } from "./client";
import { parseUsername, USERNAME_MAX, USERNAME_RULE } from "./username";

export function UsernameLine({ username }: { username: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = parseUsername(String(new FormData(event.currentTarget).get("newUsername")));
    if (!next) return setError(`Use ${USERNAME_RULE}.`);
    setPending(true);
    setError(null);
    const failure = await authClient.updateUser({ username: next, displayUsername: next }).then(
      (r) => (r.error ? (r.error.code ?? "UNKNOWN") : null),
      () => "UNKNOWN",
    );
    setPending(false);
    if (failure) {
      return setError(
        failure === "USERNAME_IS_ALREADY_TAKEN"
          ? "Someone already has that username. Try a funnier one."
          : "Couldn't change it. Try again in a moment.",
      );
    }
    setEditing(false);
    router.refresh();
  }

  if (!editing) {
    return (
      <p className="mt-1 text-lg font-semibold">
        You&apos;re <span className="font-extrabold break-all">@{username}</span>{" "}
        <button
          className="inline-flex min-h-11 cursor-pointer items-center px-1 font-bold underline decoration-2 underline-offset-4"
          onClick={() => {
            setError(null);
            setEditing(true);
          }}
        >
          Change
        </button>
      </p>
    );
  }

  return (
    <form method="post" onSubmit={save} className="mt-3 max-w-sm space-y-3 rounded-card bg-surface p-4 text-ink">
      <Field
        label="New username"
        name="newUsername"
        defaultValue={username}
        hint={USERNAME_RULE}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={USERNAME_MAX + 1}
        required
        autoFocus
      />
      <FormError>{error}</FormError>
      <div className="flex gap-3">
        <button className={button.primary} disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" className={button.quiet} onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
