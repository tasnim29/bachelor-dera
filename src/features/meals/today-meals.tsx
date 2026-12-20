import Link from "next/link";
import { formatDate } from "@/lib/dates";
import { DayControls } from "./day-controls";
import type { Upcoming } from "./service";

/** Today's switches, for the mess's front page. */
export function TodayMeals({ upcoming }: { upcoming: Upcoming }) {
  const [today] = upcoming.days;
  const label = formatDate(today.date, { weekday: "long", day: "numeric", month: "long" });
  return (
    <section
      aria-labelledby="today-title"
      className="rise rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4">
        <div>
          <h2 id="today-title" className="text-xl font-semibold">
            Are you eating today?
          </h2>
          <p className="text-muted tabular-nums">
            Cooking for {today.lunches} at lunch, {today.dinners} at dinner
          </p>
        </div>
        <Link
          href="/meals"
          className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4"
        >
          All meals
        </Link>
      </div>
      <DayControls membershipId={upcoming.membershipId} date={today.date} label={label} day={today.mine} guests />
    </section>
  );
}
