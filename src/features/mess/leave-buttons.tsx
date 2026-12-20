"use client";

import { useActionState, type ReactNode } from "react";
import { button } from "@/components/ui/button";
import { DialogButton } from "@/components/ui/dialog-button";
import { Field, FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { leaveMessAction, removeMemberAction } from "./actions";

const trigger =
  "min-h-11 w-full cursor-pointer rounded-control font-bold underline-offset-4 transition-colors hover:bg-surface/60 hover:underline";

type ConfirmProps = {
  action: (error: string | null, form: FormData) => Promise<string | null>;
  close: () => void;
  submit: string;
  children: ReactNode;
};

function Confirm({ action, close, submit, children }: ConfirmProps) {
  const t = useT();
  const [error, send, pending] = useActionState(action, null);
  return (
    <form action={send} className="space-y-4 pb-5">
      {children}
      <FormError>{error}</FormError>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className={button.quiet} onClick={close}>
          {t("Cancel")}
        </button>
        <button className={button.primary} disabled={pending}>
          {pending ? t("Saving…") : submit}
        </button>
      </div>
    </form>
  );
}

type RemoveProps = { member: { id: string; name: string }; today: string; earliest: string };

export function RemoveMember({ member, today, earliest }: RemoveProps) {
  const t = useT();
  const { name } = member;
  return (
    <DialogButton
      label={t("Remove")}
      ariaLabel={t("Remove {name}", { name })}
      className={trigger}
      title={t("Remove {name} from the mess?", { name })}
    >
      {(close) => (
        <Confirm action={removeMemberAction} close={close} submit={t("Remove")}>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t("Their meals stop after the last day.")}</li>
            <li>{t("What they owe or get back stays in that month's hisab, with their full share of its rent and bills.")}</li>
            <li>{t("Their later bazar days become empty. Make the schedule again to fill them.")}</li>
            <li>{t("They can't open this mess any more.")}</li>
          </ul>
          <input type="hidden" name="membershipId" value={member.id} />
          <Field label={t("Last day here")} name="lastDay" type="date" defaultValue={today} min={earliest} max={today} required />
        </Confirm>
      )}
    </DialogButton>
  );
}

/** `stuck` is a manager who still has messmates, and has to hand over first. */
export function LeaveMess({ alone, stuck }: { alone: boolean; stuck: boolean }) {
  const t = useT();
  return (
    <DialogButton label={t("Leave mess")} className={trigger} title={alone ? t("Close this mess?") : t("Leave this mess?")}>
      {(close) =>
        stuck ? (
          <div className="space-y-4 pb-5">
            <p>{t("You're the manager. Make someone else the manager first, then you can leave.")}</p>
            <button type="button" className={button.quiet} onClick={close}>
              {t("Close")}
            </button>
          </div>
        ) : (
          <Confirm action={leaveMessAction} close={close} submit={t("Leave mess")}>
            <ul className="list-disc space-y-1 pl-5">
              <li>{t("Today is your last day here, and today's meals still count.")}</li>
              {alone ? (
                <li>{t("Nobody else is here, so this mess closes and nobody can open it again.")}</li>
              ) : (
                <>
                  <li>{t("What you owe or get back stays in this month's hisab. Settle it with your manager.")}</li>
                  <li>{t("You won't see this mess's hisab any more. Save the report first if you need it.")}</li>
                </>
              )}
            </ul>
          </Confirm>
        )
      }
    </DialogButton>
  );
}
