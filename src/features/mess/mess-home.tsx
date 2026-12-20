import { CopyCode } from "./copy-code";
import { formatJoinCode } from "./join-code";
import type { MyMess } from "./service";

export function MessHome({ mess }: { mess: MyMess }) {
  const code = formatJoinCode(mess.joinCode);
  const alone = mess.members.length === 1;
  return (
    <div className="space-y-10">
      <h1 className="text-4xl leading-tight font-bold break-words sm:text-5xl">{mess.name}</h1>

      {/* Painted like the tin number plate on the back of a rickshaw. */}
      <section
        aria-labelledby="code-title"
        className="rounded-lg border-4 border-double border-ink bg-marigold px-5 py-4 text-center"
      >
        <h2 id="code-title" className="font-semibold">
          Join code
        </h2>
        <p className="text-4xl font-extrabold tracking-wider whitespace-nowrap select-all sm:text-5xl">
          {code}
        </p>
        <CopyCode code={code} />
      </section>

      <section aria-labelledby="members-title">
        <h2 id="members-title" className="text-2xl font-bold">
          {alone ? "Only you so far" : `${mess.members.length} members`}
        </h2>
        {alone && (
          <p className="mt-1 text-lg text-muted">Send the code to your messmates so they can join.</p>
        )}
        <ul className="mt-3 divide-y divide-ink/15 border-y border-ink/15">
          {mess.members.map((member) => (
            <li key={member.id} className="flex min-h-14 items-center justify-between gap-4 py-2 text-lg">
              <span className="min-w-0 break-words">
                {member.name}
                {member.isYou && <span className="text-muted"> (you)</span>}
              </span>
              {member.role === "manager" && (
                <span className="rounded bg-peacock px-2.5 py-0.5 text-base font-semibold text-paper">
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
