"use client";

import { useActionState, useId, useRef } from "react";
import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { handOverManagerAction } from "./actions";

export function MakeManager({ member }: { member: { id: string; username: string } }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [error, handOver, pending] = useActionState(handOverManagerAction, null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={`Make @${member.username} the manager`}
        className="min-h-11 w-full cursor-pointer rounded-control border border-line text-sm font-medium text-muted transition-colors hover:border-control hover:text-ink"
      >
        Make manager
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="pop-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-6 text-ink"
      >
        <h2 id={titleId} className="text-xl font-semibold break-words">
          Make @{member.username} the manager?
        </h2>
        <p className="mt-2 text-muted">
          You&apos;ll become a normal member. Only @{member.username} can make you the manager again.
        </p>
        <div className="mt-3">
          <FormError>{error}</FormError>
        </div>
        <form action={handOver} className="mt-5 flex flex-wrap justify-end gap-3">
          <input type="hidden" name="membershipId" value={member.id} />
          <button type="button" className={button.quiet} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button className={button.primary} disabled={pending}>
            {pending ? "Changing…" : "Make manager"}
          </button>
        </form>
      </dialog>
    </>
  );
}
