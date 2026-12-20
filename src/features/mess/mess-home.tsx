import { AutoRefresh } from "@/components/ui/auto-refresh";
import { Avatar } from "@/features/profile/avatar";
import { RequestRow } from "./request-row";
import type { MyMess } from "./service";

export function MessHome({ mess }: { mess: MyMess }) {
  const alone = mess.members.length === 1;
  return (
    <div className="space-y-10">
      {mess.role === "manager" && <AutoRefresh />}
      <h1 className="text-4xl leading-tight font-bold break-words sm:text-5xl">{mess.name}</h1>

      {mess.requests.length > 0 && (
        <section
          aria-labelledby="requests-title"
          className="rounded-lg border-4 border-double border-ink bg-marigold px-5 pt-4 pb-1"
        >
          <h2 id="requests-title" className="text-2xl font-bold">
            {mess.requests.length === 1 ? "New request" : `${mess.requests.length} new requests`}
          </h2>
          <ul className="divide-y divide-ink/25">
            {mess.requests.map((request) => (
              <RequestRow key={request.id} request={request} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="members-title">
        <h2 id="members-title" className="text-2xl font-bold">
          {alone ? "Only you so far" : `${mess.members.length} members`}
        </h2>
        {alone && (
          <p className="mt-1 text-lg text-muted">
            Ask your messmates to sign up and tap Join next to {mess.name}. You&apos;ll accept them
            here.
          </p>
        )}
        <ul className="mt-3 divide-y divide-ink/15 border-y border-ink/15">
          {mess.members.map((member) => (
            <li key={member.id} className="flex min-h-16 items-center gap-3 py-2.5">
              <Avatar username={member.username} image={member.image} />
              <div className="min-w-0 flex-1 leading-snug">
                <p className="text-lg font-semibold break-all">@{member.username}</p>
                <p className="break-words text-muted">
                  {member.name}
                  {member.isYou && " (you)"}
                </p>
              </div>
              {member.role === "manager" && (
                <span className="rounded bg-peacock px-2.5 py-0.5 font-semibold text-paper">
                  Manager
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
