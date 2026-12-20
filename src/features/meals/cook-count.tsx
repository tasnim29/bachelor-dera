import { PotArt } from "@/components/art/food";
import { Hero } from "@/components/ui/hero";
import { RollingNumber } from "@/components/ui/rolling-number";
import { getT } from "@/lib/i18n/server";
import type { PlannedDay } from "./service";

/** How many to cook for, guests included. */
export async function CookCount({ today, tomorrow }: { today: PlannedDay; tomorrow: PlannedDay }) {
  const t = await getT();
  return (
    <Hero id="cook-doodles" art={<PotArt className="mx-auto size-44 sm:size-72" />}>
      <h1 className="text-2xl font-bold">{t("Cook for today")}</h1>
      <dl className="mt-2 flex gap-10 sm:gap-14">
        {[
          [t("Lunch"), t.number(today.lunches)],
          [t("Dinner"), t.number(today.dinners)],
        ].map(([name, count]) => (
          <div key={name} className="flex flex-col-reverse">
            <dt className="text-lg font-bold">{name}</dt>
            <dd className="font-display text-7xl font-extrabold sm:text-8xl">
              <RollingNumber text={count} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-lg font-semibold">
        {t("{day}: {lunches} lunch, {dinners} dinner", {
          day: t("Tomorrow"),
          lunches: tomorrow.lunches,
          dinners: tomorrow.dinners,
        })}
      </p>
    </Hero>
  );
}
