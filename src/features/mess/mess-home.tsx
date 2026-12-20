import type { CSSProperties, ReactNode } from "react";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Panel } from "@/components/ui/panel";
import { Avatar } from "@/features/profile/avatar";
import { MakeManager } from "./make-manager";
import { RequestRow } from "./request-row";
import type { MyMess } from "./service";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** `children` sits between anything waiting for an answer and the member list. */
export function MessHome({ mess, children }: { mess: MyMess; children?: ReactNode }) {
  const alone = mess.members.length === 1;
  const manager = mess.members.find((m) => m.role === "manager");
  return (
    <div className="space-y-8">
      {/* Keeps requests, new members and a change of manager up to date. */}
      <AutoRefresh />
      <Panel className="rise">
        <div className="flex min-h-52 flex-col justify-end px-5 py-6 sm:min-h-64 sm:px-8 sm:py-8">
          <h1 className="max-w-xl text-4xl leading-[1.05] font-semibold tracking-tight break-words sm:text-6xl">
            {mess.name}
          </h1>
          <p className="mt-3 text-panel-muted">
            {mess.members.length} {alone ? "member" : "members"}
            {manager && (manager.isYou ? ", managed by you" : `, managed by @${manager.username}`)}
          </p>
        </div>
      </Panel>

      {mess.requests.length > 0 && (
        <section
          aria-labelledby="requests-title"
          className="rise rounded-card border border-accent bg-accent-soft px-5 pt-5 pb-1"
        >
          <h2 id="requests-title" className="text-xl font-semibold">
            {mess.requests.length === 1 ? "New request" : `${mess.requests.length} new requests`}
          </h2>
          <ul className="divide-y divide-accent/25">
            {mess.requests.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </ul>
        </section>
      )}

      {children}

      <section aria-labelledby="members-title">
        <h2 id="members-title" className="text-xl font-semibold">
          {alone ? "Only you so far" : "Members"}
        </h2>
        {alone && (
          <p className="mt-1 max-w-prose text-muted">
            Ask your messmates to sign up and tap Join next to {mess.name}. You&apos;ll accept them
            here.
          </p>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mess.members.map((member, i) => (
            <li
              key={member.id}
              style={order(i + 1)}
              className="rise flex min-w-0 flex-col gap-4 rounded-card border border-line bg-surface p-4 transition duration-300 ease-out-quick hover:-translate-y-0.5 hover:border-accent"
            >
              <div className="flex items-center gap-3.5">
                <Avatar username={member.username} image={member.image} className="size-14 text-2xl" />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-semibold break-words">@{member.username}</p>
                  <p className="text-sm break-words text-muted">
                    {member.name}
                    {member.isYou && " (you)"}
                  </p>
                </div>
                {member.role === "manager" && (
                  <span className="rounded-control bg-accent-soft px-2.5 py-1 text-sm font-semibold text-accent">
                    Manager
                  </span>
                )}
              </div>
              {mess.role === "manager" && !member.isYou && <MakeManager member={member} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
