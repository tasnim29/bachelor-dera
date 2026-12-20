import Link from "next/link";
import { BasketArt } from "@/components/art/food";
import { button, textLink } from "@/components/ui/button";
import { Avatar } from "@/features/profile/avatar";
import { addDays } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { turnsFrom, type Schedule } from "./duties";
import type { MoneyMonth } from "./service";

/** On the home page: who is on bazar now, how far into their turn they are, and who is next. */
export async function DutyToday({ schedule, trips }: { schedule: Schedule; trips: MoneyMonth["trips"] }) {
  const t = await getT();
  const dayName = (date: string) => t.date(date, { weekday: "long", day: "numeric", month: "short" });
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
  const when = (date: string) => (date === addDays(today, 1) ? t("Tomorrow") : dayName(date));
  const spent = trips.filter((trip) => trip.date === today).reduce((sum, trip) => sum + trip.totalPaisa, 0);

  return (
    <section aria-labelledby="duty-title" className="rise card relative overflow-hidden bg-lemon p-5 sm:p-6">
      <BasketArt className="art absolute -right-3 -bottom-4 size-28 sm:right-6 sm:bottom-4 sm:size-48" />
      <div className="relative sm:pr-56">
        <h2 id="duty-title" className="text-lg font-bold">
          {t("On bazar now")}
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
                  {shopper.isYou ? t("It's you!") : shopper.name}
                </p>
                <p className="font-semibold">
                  {now.days.length === 1
                    ? t("Just for today")
                    : t("Day {day} of {count}, until {date}", {
                        day: now.days.indexOf(today) + 1,
                        count: now.days.length,
                        date: dayName(now.days.at(-1)!),
                      })}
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
              {spent ? t("{amount} of bazar added today", { amount: t.taka(spent) }) : t("No bazar added yet today")}
            </p>
          </>
        ) : (
          <p className="mt-1 font-display text-2xl leading-tight font-bold">{t("Nobody is on bazar today")}</p>
        )}
        {next && nextPerson && (
          <div className="mt-3 flex items-center gap-2.5 pr-24 sm:pr-0">
            <Avatar name={nextPerson.name} image={nextPerson.image} className="size-9 text-base" />
            <p className="min-w-0 leading-snug">
              <span className="block font-bold break-words">{t("Next")}: {nextPerson.isYou ? t("you") : nextPerson.name}</span>
              <span className="text-sm">{when(next.days[0])}</span>
            </p>
          </div>
        )}
        {mine && mine !== next && (
          <p className="mt-2 pr-24 text-sm sm:pr-0">{t("Your next turn")}: {when(mine.days[0])}</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 pr-24 sm:pr-0">
          {shopper?.isYou && (
            <Link href="/bazar" className={button.primary}>
              {t("Add bazar")}
            </Link>
          )}
          <Link href="/bazar" className={textLink}>
            {turns.length || !isManager ? t("See the schedule") : t("Make a schedule")}
          </Link>
        </div>
      </div>
    </section>
  );
}
