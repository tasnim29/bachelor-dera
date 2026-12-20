import { removeInviteAction } from "./actions";
import { InviteForm } from "./invite-form";
import type { MyMess } from "./service";

function Person({ name, username, isYou }: { name: string; username: string; isYou?: boolean }) {
  return (
    <div className="min-w-0 leading-snug">
      <p className="text-lg font-semibold break-all">@{username}</p>
      <p className="break-words text-muted">
        {name}
        {isYou && " (you)"}
      </p>
    </div>
  );
}

const list = "mt-3 divide-y divide-ink/15 border-y border-ink/15";
const row = "flex min-h-16 items-center justify-between gap-4 py-2.5";

export function MessHome({ mess }: { mess: MyMess }) {
  const isManager = mess.role === "manager";
  const alone = mess.members.length === 1;
  return (
    <div className="space-y-10">
      <h1 className="text-4xl leading-tight font-bold break-words sm:text-5xl">{mess.name}</h1>

      <section aria-labelledby="members-title">
        <h2 id="members-title" className="text-2xl font-bold">
          {alone ? "Only you so far" : `${mess.members.length} members`}
        </h2>
        <ul className={list}>
          {mess.members.map((member) => (
            <li key={member.id} className={row}>
              <Person {...member} />
              {member.role === "manager" && (
                <span className="rounded bg-peacock px-2.5 py-0.5 font-semibold text-paper">
                  Manager
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {mess.invited.length > 0 && (
        <section aria-labelledby="invited-title">
          <h2 id="invited-title" className="text-2xl font-bold">
            Waiting to join
          </h2>
          <ul className={list}>
            {mess.invited.map((person) => (
              <li key={person.id} className={row}>
                <Person {...person} />
                {isManager && (
                  <form action={removeInviteAction}>
                    <input type="hidden" name="inviteId" value={person.id} />
                    <button
                      aria-label={`Cancel the invite for @${person.username}`}
                      className="min-h-11 cursor-pointer px-2 font-semibold underline underline-offset-4"
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isManager && (
        <section aria-labelledby="invite-title">
          <h2 id="invite-title" className="mb-3 text-2xl font-bold">
            Invite a messmate
          </h2>
          <InviteForm />
        </section>
      )}
    </div>
  );
}
