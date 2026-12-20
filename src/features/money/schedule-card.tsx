"use client";

import { useState } from "react";
import { button, textLink } from "@/components/ui/button";
import { shortName } from "@/features/mess/names";
import { Avatar } from "@/features/profile/avatar";
import { eachDay, lastDayOf } from "@/lib/dates";
import { useT } from "@/lib/i18n/client";
import type { Duty, Schedule } from "./duties";
import { MakeScheduleDialog, SwapDialog } from "./schedule-dialogs";
import type { Person } from "./service";

// Any Sunday to Saturday, for the names.
const WEEK = eachDay("2026-01-04", "2026-01-10");

/** Whose bazar day it is, for this month and the next. */
export function ScheduleCard({ schedule }: { schedule: Schedule }) {
  const t = useT();
  const { today, isManager, people, months } = schedule;
  const [tab, setTab] = useState(0);
  const { month, duties } = months[tab];
  const first = `${month}-01`;
  const fromToday = tab === 0;
  const name = t.date(first, { month: "long" });

  return (
    <section aria-labelledby="schedule-title" className="rise card bg-surface p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="schedule-title" className="text-2xl font-bold">
          {t("Whose bazar day?")}
        </h2>
        <div role="group" aria-label={t("Month")} className="flex rounded-control bg-raised p-1">
          {months.map((m, i) => (
            <button
              key={m.month}
              type="button"
              aria-pressed={i === tab}
              onClick={() => setTab(i)}
              className={`min-h-10 cursor-pointer rounded-[0.625rem] px-3.5 font-bold transition-colors ${i === tab ? "bg-surface text-accent" : "text-muted hover:text-ink"}`}
            >
              {t.date(`${m.month}-01`, { month: "long" })}
            </button>
          ))}
        </div>
      </div>

      {duties.length === 0 ? (
        <p className="text-muted">
          {isManager
            ? t("Share out {month}'s bazar days equally between everyone.", { month: name })
            : t("Your manager hasn't made a schedule for {month} yet.", { month: name })}
        </p>
      ) : (
        <>
          <Calendar key={month} {...{ first, duties, today, people, isManager }} />
          <Turns duties={duties} people={people} today={today} />
        </>
      )}
      {isManager && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <MakeScheduleDialog
            key={month}
            month={month}
            people={people}
            days={eachDay(fromToday ? today : first, lastDayOf(month)).length}
            fromToday={fromToday}
            replacing={duties.length > 0}
            className={duties.length ? textLink : button.primary}
          />
          {duties.length > 0 && <p className="text-sm text-muted">{t("Tap a day to give it to someone else.")}</p>}
        </div>
      )}
    </section>
  );
}

type CalendarProps = { first: string; duties: Duty[]; today: string; people: Person[]; isManager: boolean };

function Calendar({ first, duties, today, people, isManager }: CalendarProps) {
  const t = useT();
  const names = people.map((p) => p.name);
  const start = new Date(`${first}T00:00:00Z`).getUTCDay() + 1;
  return (
    <div>
      <div aria-hidden="true" className="mb-1 grid grid-cols-7 gap-1 text-center text-sm font-bold text-muted">
        {WEEK.map((day) => (
          <span key={day}>{t.date(day, { weekday: "short" })}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {eachDay(first, lastDayOf(first.slice(0, 7))).map((date, i) => {
          const duty = duties.find((d) => d.date === date);
          const person = people.find((p) => p.id === duty?.membershipId);
          const label = `${t.date(date, { weekday: "long", day: "numeric", month: "long" })}: ${
            person ? (person.isYou ? t("you") : person.name) : t("nobody")
          }`;
          const look = `flex min-h-20 w-full flex-col items-center gap-1 rounded-control py-1.5 text-sm leading-none font-bold ${
            person?.isYou ? "bg-peach" : "bg-raised"
          } ${date < today ? "opacity-55" : ""} ${date === today ? "ring-3 ring-accent" : ""}`;
          const face = (
            <>
              <span aria-hidden="true">{t.number(Number(date.slice(8)))}</span>
              {person && (
                <>
                  <Avatar name={person.name} image={person.image} className="size-8 text-sm" />
                  <span aria-hidden="true" className="w-full truncate px-0.5 text-center text-[0.6875rem] leading-tight sm:text-sm">
                    {person.isYou ? t("You") : shortName(person.name, names)}
                  </span>
                </>
              )}
            </>
          );
          return (
            <li key={date} style={i === 0 ? { gridColumnStart: start } : undefined}>
              {duty && isManager && date >= today ? (
                <SwapDialog
                  duty={duty}
                  people={people}
                  label={face}
                  ariaLabel={`${label}. ${t("Change")}`}
                  className={`${look} cursor-pointer transition duration-200 hover:bg-lemon active:scale-92`}
                />
              ) : (
                <div className={look}>
                  <span className="sr-only">{label}</span>
                  {face}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Turns({ duties, people, today }: { duties: Duty[]; people: Person[]; today: string }) {
  const t = useT();
  return (
    <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
      {people.map((person) => {
        const days = duties.filter((d) => d.membershipId === person.id);
        const next = days.find((d) => d.date >= today);
        return (
          <li key={person.id} className="flex items-center gap-2.5">
            <Avatar name={person.name} image={person.image} className="size-9 text-base" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-bold">{person.isYou ? t("You") : person.name}</span>
              {next && (
                <span className="text-sm text-muted">
                  {next.date === today ? t("Today") : t("Next {date}", { date: t.date(next.date, { weekday: "short", day: "numeric", month: "short" }) })}
                </span>
              )}
            </span>
            <span className="font-bold tabular-nums">
              {t(days.length === 1 ? "{count} day" : "{count} days", { count: days.length })}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
