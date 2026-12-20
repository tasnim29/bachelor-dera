"use client";

import { useState } from "react";
import { button, textLink } from "@/components/ui/button";
import { Avatar } from "@/features/profile/avatar";
import { eachDay, formatDate, lastDayOf } from "@/lib/dates";
import type { Duty, Schedule } from "./duties";
import { MakeScheduleDialog, SwapDialog } from "./schedule-dialogs";
import type { Person } from "./service";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Whose bazar day it is, for this month and the next. */
export function ScheduleCard({ schedule }: { schedule: Schedule }) {
  const { today, isManager, people, months } = schedule;
  const [tab, setTab] = useState(0);
  const { month, duties } = months[tab];
  const first = `${month}-01`;
  const fromToday = tab === 0;
  const name = formatDate(first, { month: "long" });

  return (
    <section aria-labelledby="schedule-title" className="rise card bg-surface p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="schedule-title" className="text-2xl font-bold">
          Whose bazar day?
        </h2>
        <div role="group" aria-label="Month" className="flex rounded-control bg-raised p-1">
          {months.map((m, i) => (
            <button
              key={m.month}
              type="button"
              aria-pressed={i === tab}
              onClick={() => setTab(i)}
              className={`min-h-10 cursor-pointer rounded-[0.625rem] px-3.5 font-bold transition-colors ${i === tab ? "bg-surface text-accent" : "text-muted hover:text-ink"}`}
            >
              {formatDate(`${m.month}-01`, { month: "long" })}
            </button>
          ))}
        </div>
      </div>

      {duties.length === 0 ? (
        <p className="text-muted">
          {isManager
            ? `Share out ${name}'s bazar days equally between everyone.`
            : `Your manager hasn't made a schedule for ${name} yet.`}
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
          {duties.length > 0 && <p className="text-sm text-muted">Tap a day to give it to someone else.</p>}
        </div>
      )}
    </section>
  );
}

type CalendarProps = { first: string; duties: Duty[]; today: string; people: Person[]; isManager: boolean };

function Calendar({ first, duties, today, people, isManager }: CalendarProps) {
  const start = WEEKDAYS.indexOf(formatDate(first, { weekday: "short" })) + 1;
  return (
    <div>
      <div aria-hidden="true" className="mb-1 grid grid-cols-7 gap-1 text-center text-sm font-bold text-muted">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {eachDay(first, lastDayOf(first.slice(0, 7))).map((date, i) => {
          const duty = duties.find((d) => d.date === date);
          const person = people.find((p) => p.id === duty?.membershipId);
          const label = `${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}: ${
            person ? (person.isYou ? "you" : `@${person.username}`) : "nobody"
          }`;
          const look = `flex min-h-16 w-full flex-col items-center gap-1 rounded-control py-1.5 text-sm leading-none font-bold ${
            person?.isYou ? "bg-peach" : "bg-raised"
          } ${date < today ? "opacity-55" : ""} ${date === today ? "ring-3 ring-accent" : ""}`;
          const face = (
            <>
              <span aria-hidden="true">{Number(date.slice(8))}</span>
              {person && <Avatar username={person.username} image={person.image} className="size-8 text-sm" />}
            </>
          );
          return (
            <li key={date} style={i === 0 ? { gridColumnStart: start } : undefined}>
              {duty && isManager && date >= today ? (
                <SwapDialog
                  duty={duty}
                  people={people}
                  label={face}
                  ariaLabel={`${label}. Change`}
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
  return (
    <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
      {people.map((person) => {
        const days = duties.filter((d) => d.membershipId === person.id);
        const next = days.find((d) => d.date >= today);
        return (
          <li key={person.id} className="flex items-center gap-2.5">
            <Avatar username={person.username} image={person.image} className="size-9 text-base" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-bold">{person.isYou ? "You" : `@${person.username}`}</span>
              {next && (
                <span className="text-sm text-muted">
                  {next.date === today ? "Today" : `Next ${formatDate(next.date, { weekday: "short", day: "numeric", month: "short" })}`}
                </span>
              )}
            </span>
            <span className="font-bold tabular-nums">
              {days.length} {days.length === 1 ? "day" : "days"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
