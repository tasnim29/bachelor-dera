import { BagArt } from "@/components/art/food";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { MonthNav } from "@/components/ui/month-nav";
import { addDays } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { AwayForm } from "./away-form";
import { CookCount } from "./cook-count";
import { PLAN_DAYS } from "./day";
import { DayControls } from "./day-controls";
import { MonthTable } from "./month-table";
import type { MonthMeals, Upcoming } from "./service";

const card = "rise card bg-surface p-4 sm:p-6";

export async function MealsPage({ upcoming, month }: { upcoming: Upcoming; month: MonthMeals }) {
  const t = await getT();
  const long = (date: string) => t.date(date, { weekday: "long", day: "numeric", month: "long" });
  const short = (date: string) => t.date(date, { day: "numeric", month: "short" });
  const { membershipId, days, away } = upcoming;
  const [today, tomorrow, ...later] = days;
  const thisMonth = today.date.slice(0, 7);
  return (
    <div className="space-y-6">
      <AutoRefresh />
      <CookCount today={today} tomorrow={tomorrow} />

      <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          {[today, tomorrow].map(({ date, mine }, i) => (
            <section key={date} aria-label={t(i ? "Your meals tomorrow" : "Your meals today")} className={card}>
              <h2 className="text-2xl font-bold">{i ? t("Tomorrow") : t("Today")}</h2>
              <p className="mb-4 text-muted">{long(date)}</p>
              <DayControls membershipId={membershipId} date={date} label={long(date)} day={mine} big />
            </section>
          ))}
        </div>
        <div className="space-y-5">
          <section aria-labelledby="later-title" className={card}>
            <h2 id="later-title" className="text-2xl font-bold">
              {t("Later this week")}
            </h2>
            <ul className="mt-3 space-y-3">
              {later.map(({ date, mine }) => (
                <li key={date} className="grid grid-cols-[3.75rem_1fr] items-center gap-2">
                  <span className="leading-tight">
                    <span className="block font-bold">{t.date(date, { weekday: "short" })}</span>
                    <span className="text-sm text-muted">{short(date)}</span>
                  </span>
                  <DayControls membershipId={membershipId} date={date} label={long(date)} day={mine} />
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="away-title" className="rise card bg-lemon p-4 sm:p-6">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 id="away-title" className="text-2xl font-bold">
                {t("Going home?")}
              </h2>
              <BagArt className="size-20 shrink-0" />
            </div>
            <AwayForm
              today={today.date}
              last={addDays(today.date, PLAN_DAYS)}
              away={away.map(({ from, to }) => ({
                from,
                to,
                text: from === to ? short(from) : t("{from} to {to}", { from: short(from), to: short(to) }),
              }))}
            />
          </section>
        </div>
      </div>

      <section aria-labelledby="month-title">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="month-title" className="text-2xl font-bold">
            {t.date(`${month.month}-01`, { month: "long", year: "numeric" })}
          </h2>
          <MonthNav path="/meals" month={month.month} firstMonth={month.firstMonth} thisMonth={thisMonth} />
        </div>
        <p className="mb-3 text-muted">
          {month.canEdit
            ? t("Tap a number to change it. Changes you make for others are recorded.")
            : t("Wrong number on a past day? Ask your manager to change it.")}
        </p>
        <MonthTable key={month.month} month={month} />
      </section>
    </div>
  );
}
