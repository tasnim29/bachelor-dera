import { Panel } from "@/components/ui/panel";
import { RollingNumber } from "@/components/ui/rolling-number";
import type { PlannedDay } from "./service";

/** How many to cook for, guests included. */
export function CookCount({ today, tomorrow }: { today: PlannedDay; tomorrow: PlannedDay }) {
  return (
    <Panel className="rise">
      <div className="px-5 py-6 sm:px-8 sm:py-8">
        <h1 className="text-panel-muted">Cook for today</h1>
        <dl className="mt-3 flex gap-10 sm:gap-16">
          {[
            ["Lunch", today.lunches],
            ["Dinner", today.dinners],
          ].map(([name, count]) => (
            <div key={name}>
              <dd className="text-6xl font-semibold tracking-tight sm:text-8xl">
                <RollingNumber text={String(count)} />
              </dd>
              <dt className="mt-2 font-medium">{name}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-panel-muted tabular-nums">
          Tomorrow: {tomorrow.lunches} lunch, {tomorrow.dinners} dinner
        </p>
      </div>
    </Panel>
  );
}
