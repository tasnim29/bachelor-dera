"use client";

import { useActionState } from "react";
import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { Avatar } from "@/features/profile/avatar";
import { answerRequestAction } from "./actions";

type Props = { request: { id: string; name: string; username: string; image: string | null } };

export function RequestRow({ request }: Props) {
  const [error, answer, pending] = useActionState(answerRequestAction, null);
  return (
    <li className="space-y-3 py-4">
      <div className="flex items-center gap-3">
        <Avatar username={request.username} image={request.image} />
        <p className="min-w-0 leading-snug break-words">
          <strong className="font-extrabold break-words">@{request.username}</strong> ({request.name}) wants to join
        </p>
      </div>
      <FormError>{error}</FormError>
      <form action={answer} className="flex gap-3">
        <input type="hidden" name="requestId" value={request.id} />
        <button name="answer" value="accept" className={button.primary} disabled={pending}>
          Accept
        </button>
        <button name="answer" value="decline" className={button.quiet} disabled={pending}>
          Decline
        </button>
      </form>
    </li>
  );
}
