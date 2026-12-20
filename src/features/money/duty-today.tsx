import Link from "next/link";
import { BasketArt } from "@/components/art/food";
import { button, textLink } from "@/components/ui/button";
import { Avatar } from "@/features/profile/avatar";
import { addDays, formatDate } from "@/lib/dates";
import { formatTaka } from "@/lib/money";
import { turnsFrom, type Schedule } from "./duties";
import type { MoneyMonth } from "./service";

const dayName = (date: string) => formatDate(date, { weekday: "long", day: "numeric", month: "short" });

/** On the home page: who is on bazar now, how far into their turn they are, and who is next. */
export function DutyToday({ schedule, trips }: { schedule: Schedule; trips: MoneyMonth["trips"] }) {
  const { today, isManager, people } = schedule;
  const turns = turnsFrom(
    schedule.months.flatMap((m) => m.duties),
    today,
  );
  const person = (id?: string) => people.find((p) => p.id === id);
  const now = turns[0]?.days.includes(today) ? turns[0] : null;
  const shopper = person(now?.membershipId);
  const next = turns.find((turn) => turn !== now && person(turn.membershipId));
  const nextPerson = person(next?.membershipId);
  const mine = turns.find((turn) => turn !== now && person(turn.membershipId)?.isYou);
  const when = (date: string) => (date === addDays(today, 1) ? "Tomorrow" : dayName(date));
  const spent = trips.filter((t) => t.date === today).reduce((sum, t) => sum + t.totalPaisa, 0);

  return (
    <section aria-labelledby="duty-title" className="rise card relative overflow-hidden bg-lemon p-5 sm:p-6">
      <BasketArt className="art absolute -right-3 -bottom-4 size-28 sm:right-6 sm:bottom-4 sm:size-48" />
      <div className="relative sm:pr-56">
        <h2 id="duty-title" className="text-lg font-bold">
          On bazar now
        </h2>
        {now && shopper ? (
          <>
            <div className="mt-3 flex items-center gap-4">
              <Avatar
                name={shopper.name}
                image={shopper.image}
                className="size-20 text-4xl sm:size-24"
              />
              <div className="min-w-0">
                <p className="font-display text-3xl leading-tight font-extrabold break-words sm:text-4xl">
                  {shopper.isYou ? "It's you!" : shopper.name}
                </p>
                <p className="font-semibold">
                  {now.days.length === 1
                    ? "Just for today"
                    : `Day ${now.days.indexOf(today) + 1} of ${now.days.length}, until ${dayName(now.days.at(-1)!)}`}
                </p>
              </div>
            </div>
            {now.days.length > 1 && (
              <div aria-hidden="true" className="mt-4 flex max-w-96 gap-1.5">
                {now.days.map((day) => (
                  <span key={day} className={`h-2.5 flex-1 rounded-full ${day <= today ? "bg-accent" : "bg-ink/15"}`} />
                ))}
              </div>
            )}
            <p className="mt-4 font-semibold">
              {spent ? `${formatTaka(spent)} of bazar added today` : "No bazar added yet today"}
            </p>
          </>
        ) : (
          <p className="mt-1 font-display text-2xl leading-tight font-bold">Nobody is on bazar today</p>
        )}
        {next && nextPerson && (
          <div className="mt-3 flex items-center gap-2.5 pr-24 sm:pr-0">
            <Avatar name={nextPerson.name} image={nextPerson.image} className="size-9 text-base" />
            <p className="min-w-0 leading-snug">
              <span className="block font-bold break-words">Next: {nextPerson.isYou ? "you" : nextPerson.name}</span>
              <span className="text-sm">{when(next.days[0])}</span>
            </p>
          </div>
        )}
        {mine && mine !== next && (
          <p className="mt-2 pr-24 text-sm sm:pr-0">Your next turn: {when(mine.days[0])}</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 pr-24 sm:pr-0">
          {shopper?.isYou && (
            <Link href="/bazar" className={button.primary}>
              Add bazar
            </Link>
          )}
          <Link href="/bazar" className={textLink}>
            {turns.length || !isManager ? "See the schedule" : "Make a schedule"}
          </Link>
        </div>
      </div>
    </section>
  );
}
