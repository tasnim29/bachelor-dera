import Link from "next/link";
import { button } from "@/components/ui/button";
import { addMonths } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import type { MoneyMonth } from "./service";

/** In the first week of a month, invites everyone to last month's Mess Wrapped. */
export async function WrappedInvite({ money }: { money: Pick<MoneyMonth, "today" | "firstMonth"> }) {
  const last = addMonths(money.today.slice(0, 7), -1);
  if (Number(money.today.slice(8)) > 7 || last < money.firstMonth) return null;
  const t = await getT();
  const month = t.date(`${last}-01`, { month: "long" });
  return (
    <section aria-labelledby="wrapped-title" className="rise card flex flex-wrap items-center justify-between gap-4 bg-lemon p-5">
      <div className="min-w-0">
        <h2 id="wrapped-title" className="text-2xl font-bold">
          {t("{month} is wrapped up", { month })}
        </h2>
        <p className="mt-1">{t("See who ate the most, who did the most bazar, and more.")}</p>
      </div>
      <Link href={`/hisab/wrapped?month=${last}`} className={button.primary}>
        {t("See {month} Wrapped", { month })}
      </Link>
    </section>
  );
}
