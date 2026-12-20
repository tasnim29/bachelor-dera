"use client";

import { useActionState, useId, useRef } from "react";
import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { handOverManagerAction } from "./actions";

export function MakeManager({ member }: { member: { id: string; name: string } }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [error, handOver, pending] = useActionState(handOverManagerAction, null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={t("Make {name} the manager", { name: member.name })}
        className="mt-auto min-h-11 w-full cursor-pointer rounded-control bg-surface/60 font-bold transition-colors hover:bg-surface"
      >
        {t("Make manager")}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="pop-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-card bg-surface p-6 shadow-lift text-ink"
      >
        <h2 id={titleId} className="text-2xl leading-tight font-bold break-words">
          {t("Make {name} the manager?", { name: member.name })}
        </h2>
        <p className="mt-2 text-muted">
          {t("You'll become a normal member. Only {name} can make you the manager again.", { name: member.name })}
        </p>
        <div className="mt-3">
          <FormError>{error}</FormError>
        </div>
        <form action={handOver} className="mt-5 flex flex-wrap justify-end gap-3">
          <input type="hidden" name="membershipId" value={member.id} />
          <button type="button" className={button.quiet} onClick={() => dialog.current?.close()}>
            {t("Cancel")}
          </button>
          <button className={button.primary} disabled={pending}>
            {pending ? t("Changing…") : t("Make manager")}
          </button>
        </form>
      </dialog>
    </>
  );
}
