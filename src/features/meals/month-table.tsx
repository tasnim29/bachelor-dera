"use client";

import { useRef, useState } from "react";
import { button } from "@/components/ui/button";
import { Avatar } from "@/features/profile/avatar";
import type { T } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { mealCount, type Day } from "./day";
import { DayControls } from "./day-controls";
import type { MonthMeals } from "./service";

function describe(day: Day, t: T) {
  const guests = day.guestLunch + day.guestDinner;
  const own = t(
    day.lunch && day.dinner ? "lunch and dinner" : day.lunch ? "lunch" : day.dinner ? "dinner" : "no meals",
  );
  return guests ? `${own}, ${t(guests === 1 ? "{count} guest meal" : "{count} guest meals", { count: guests })}` : own;
}

/** Everyone's meals, one row a day. The manager taps a number to change it. */
export function MonthTable({ month }: { month: MonthMeals }) {
  const t = useT();
  const longDate = (date: string) => t.date(date, { weekday: "long", day: "numeric", month: "long" });
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<{ person: number; date: string } | null>(null);
  const person = open && month.people[open.person];
  const day = open && month.rows.find((row) => row.date === open.date)?.days[open.person];

  return (
    <>
      <div className="card relative overflow-x-auto bg-surface" tabIndex={0} role="region" aria-label={t("Meals by day")}>
        <table className="w-full border-collapse text-center tabular-nums">
          <thead>
            <tr className="border-b border-line align-bottom">
              <th scope="col" className="sticky left-0 z-10 bg-surface px-3 py-3 text-left font-medium text-muted sm:px-4">
                {t("Day")}
              </th>
              {month.people.map((p) => (
                <th key={p.id} scope="col" className="max-w-28 min-w-20 px-2 py-3 font-normal">
                  <Avatar name={p.name} image={p.image} className="size-11 text-lg" />
                  <span className="mt-1 block truncate text-sm font-bold">{p.isYou ? t("You") : p.name}</span>
                  <span className="block font-display text-2xl font-extrabold">{t.number(p.total)}</span>
                </th>
              ))}
              <th scope="col" className="min-w-20 px-3 py-3 font-normal">
                <span className="block text-sm">{t("Everyone")}</span>
                <span className="block font-display text-2xl font-extrabold">{t.number(month.total)}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {month.rows.map((row) => (
              <tr key={row.date} className="border-b border-line last:border-0">
                <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-1 text-left font-medium whitespace-nowrap sm:px-4">
                  {t.date(row.date, { day: "numeric" })}{" "}
                  <span className="font-normal text-muted">{t.date(row.date, { weekday: "short" })}</span>
                </th>
                {row.days.map((cell, i) => {
                  const p = month.people[i];
                  if (!cell) {
                    return (
                      <td key={p.id} className="text-muted">
                        <span className="sr-only">{t("Not here yet")}</span>
                      </td>
                    );
                  }
                  const count = mealCount(cell);
                  const look = count === 0 ? "text-muted" : count === 2 ? "" : "font-extrabold text-accent";
                  return (
                    <td key={p.id} className="p-0.5">
                      {month.canEdit ? (
                        <button
                          type="button"
                          aria-label={`${p.name}, ${longDate(row.date)}: ${describe(cell, t)}. ${t("Change")}`}
                          onClick={() => {
                            setOpen({ person: i, date: row.date });
                            dialog.current?.showModal();
                          }}
                          className={`min-h-11 w-full min-w-11 cursor-pointer rounded-control transition hover:scale-110 hover:bg-peach ${look}`}
                        >
                          {t.number(count)}
                        </button>
                      ) : (
                        <span title={describe(cell, t)} className={`grid min-h-11 place-items-center ${look}`}>
                          {t.number(count)}
                        </span>
                      )}
                    </td>
                  );
                })}
                <td className="px-3 text-muted">{t.number(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="edit-day-title"
        className="pop-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-card bg-surface p-5 shadow-lift text-ink sm:p-6"
      >
        {person && day && (
          <>
            <h2 id="edit-day-title" className="text-2xl font-bold break-words">
              {person.name}
            </h2>
            <p className="mt-1 mb-5 text-muted">{longDate(open.date)}</p>
            <DayControls key={`${person.id} ${open.date}`} membershipId={person.id} date={open.date} label={longDate(open.date)} day={day} big />
            <form method="dialog" className="mt-5 flex justify-end">
              <button className={button.primary}>{t("Done")}</button>
            </form>
          </>
        )}
      </dialog>
    </>
  );
}
