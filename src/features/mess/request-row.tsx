"use client";

import { useActionState } from "react";
import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { answerRequestAction } from "./actions";

type Props = { request: { id: string; name: string; username: string } };

export function RequestRow({ request }: Props) {
  const [error, answer, pending] = useActionState(answerRequestAction, null);
  return (
    <li className="space-y-3 py-4">
      <p className="text-lg leading-snug break-words">
        <strong className="break-all">@{request.username}</strong> ({request.name}) wants to join
      </p>
      <FormError>{error}</FormError>
      <form action={answer} className="flex gap-3">
        <input type="hidden" name="requestId" value={request.id} />
        <button name="answer" value="accept" className={button.dark} disabled={pending}>
          Accept
        </button>
        <button name="answer" value="decline" className={button.quiet} disabled={pending}>
          Decline
        </button>
      </form>
    </li>
  );
}
