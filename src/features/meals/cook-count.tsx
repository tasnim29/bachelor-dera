import { PotArt } from "@/components/art/food";
import { Hero } from "@/components/ui/hero";
import { RollingNumber } from "@/components/ui/rolling-number";
import type { PlannedDay } from "./service";

/** How many to cook for, guests included. */
export function CookCount({ today, tomorrow }: { today: PlannedDay; tomorrow: PlannedDay }) {
  return (
    <Hero id="cook-doodles" art={<PotArt className="mx-auto size-44 sm:size-72" />}>
      <h1 className="text-2xl font-bold">Cook for today</h1>
      <dl className="mt-2 flex gap-10 sm:gap-14">
        {[
          ["Lunch", today.lunches],
          ["Dinner", today.dinners],
        ].map(([name, count]) => (
          <div key={name} className="flex flex-col-reverse">
            <dt className="text-lg font-bold">{name}</dt>
            <dd className="font-display text-7xl font-extrabold sm:text-8xl">
              <RollingNumber text={String(count)} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-lg font-semibold">
        Tomorrow: {tomorrow.lunches} lunch, {tomorrow.dinners} dinner
      </p>
    </Hero>
  );
}
