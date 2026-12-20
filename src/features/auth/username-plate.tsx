"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { authClient } from "./client";
import { parseUsername, USERNAME_MAX, USERNAME_RULE } from "./username";

const link = "min-h-11 cursor-pointer font-semibold underline decoration-2 underline-offset-4";

/** Your username, painted like the tin number plate on the back of a rickshaw. */
export function UsernamePlate({ username }: { username: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyLabel, setCopyLabel] = useState("Copy");

  async function copy() {
    try {
      await navigator.clipboard.writeText(`@${username}`);
      setCopyLabel("Copied");
    } catch {
      setCopyLabel("Press and hold the name to copy it");
    }
    setTimeout(() => setCopyLabel("Copy"), 2500);
  }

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

  return (
    <section
      aria-labelledby="username-title"
      className="rounded-lg border-4 border-double border-ink bg-marigold px-5 py-4 text-center"
    >
      <h2 id="username-title" className="font-semibold">
        Your username
      </h2>
      {editing ? (
        <form method="post" onSubmit={save} className="mx-auto mt-2 max-w-sm space-y-3 text-left">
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
          {error && (
            <div className="rounded bg-white px-3 py-2">
              <FormError>{error}</FormError>
            </div>
          )}
          <div className="flex gap-3">
            <button className={button.dark} disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </button>
            <button type="button" className={button.quiet} onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="text-3xl leading-tight font-extrabold break-all select-all sm:text-5xl">
            @{username}
          </p>
          <div className="flex justify-center gap-6">
            <button className={link} onClick={copy}>
              <span aria-live="polite">{copyLabel}</span>
            </button>
            <button
              className={link}
              onClick={() => {
                setError(null);
                setEditing(true);
              }}
            >
              Change
            </button>
          </div>
        </>
      )}
    </section>
  );
}
