import type { CSSProperties, ReactNode } from "react";
import { TableScene } from "@/components/art/table-scene";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Hero } from "@/components/ui/hero";
import { Avatar } from "@/features/profile/avatar";
import { dhakaDate } from "@/lib/dhaka-date";
import { getT } from "@/lib/i18n/server";
import { LeaveMess, RemoveMember } from "./leave-buttons";
import { earliestLastDay } from "./last-day";
import { MakeManager } from "./make-manager";
import { RequestRow } from "./request-row";
import type { MyMess } from "./service";

const order = (i: number) => ({ "--i": i }) as CSSProperties;
const tints = ["bg-peach", "bg-leaf", "bg-lemon"];

/** `children` sits between anything waiting for an answer and the member list. */
export async function MessHome({ mess, children }: { mess: MyMess; children?: ReactNode }) {
  const t = await getT();
  const alone = mess.members.length === 1;
  const today = dhakaDate();
  const earliest = earliestLastDay(today);
  const manager = mess.members.find((m) => m.role === "manager");
  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Keeps requests, new members and a change of manager up to date. */}
      <AutoRefresh />
      <Hero id="home-doodles" art={<TableScene className="w-full" />}>
        <h1 className="text-5xl leading-none font-extrabold break-words sm:text-6xl">{mess.name}</h1>
        <p className="mt-3 text-lg font-semibold">
          {[
            t(alone ? "{count} member" : "{count} members", { count: mess.members.length }),
            manager && (manager.isYou ? t("managed by you") : t("managed by {name}", { name: manager.name })),
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      </Hero>

      {mess.requests.length > 0 && (
        <section aria-labelledby="requests-title" className="rise card bg-leaf px-5 pt-5 pb-1 sm:px-6">
          <h2 id="requests-title" className="text-2xl font-bold">
            {mess.requests.length === 1 ? t("Someone's at the door") : t("{count} people are at the door", { count: mess.requests.length })}
          </h2>
          <ul className="divide-y-2 divide-leaf-deep/20">
            {mess.requests.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </ul>
        </section>
      )}

      {children}

      <section aria-labelledby="members-title" className="pt-2">
        <h2 id="members-title" className="text-2xl font-bold">
          {alone ? t("Only you so far") : t("Messmates")}
        </h2>
        {alone && (
          <p className="mt-1 max-w-prose text-muted">
            {t("Ask your messmates to sign up and tap Join next to {name}. You'll accept them here.", { name: mess.name })}
          </p>
        )}
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mess.members.map((member, i) => (
            <li key={member.id} style={order(i + 1)} className="rise min-w-0">
              <div className={`card lift flex h-full flex-col gap-4 p-4 ${tints[i % tints.length]}`}>
                <div className="flex items-center gap-4">
                  <span className="art shrink-0">
                    <Avatar name={member.name} image={member.image} className="size-20 text-4xl" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg leading-snug font-extrabold break-words">
                      {member.name}
                      {member.isYou && ` (${t("you")})`}
                    </p>
                    <p className="break-words">
                      @{member.username}
                    </p>
                    {member.role === "manager" && (
                      <span className="mt-1.5 inline-block rounded-control bg-accent px-3 py-0.5 text-sm font-bold text-on-accent">
                        {t("Manager")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-auto space-y-1 empty:hidden">
                  {member.isYou && <LeaveMess alone={alone} stuck={!alone && member.role === "manager"} />}
                  {mess.role === "manager" && !member.isYou && (
                    <>
                      <MakeManager member={member} />
                      <RemoveMember
                        member={{ id: member.id, name: member.name }}
                        today={today}
                        earliest={member.joinedOn > earliest ? member.joinedOn : earliest}
                      />
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
