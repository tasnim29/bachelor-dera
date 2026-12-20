import type { CSSProperties } from "react";
import { CategoryArt } from "@/components/art/small";
import { getT } from "@/lib/i18n/server";
import { CATEGORIES } from "./kinds";
import type { MoneyMonth } from "./service";

/** What the month's bazar money was spent on, biggest first. */
export async function SpendingChart({ spending, className = "" }: { spending: MoneyMonth["byCategory"]; className?: string }) {
  const t = await getT();
  const most = spending[0]?.amountPaisa ?? 1;
  return (
    <ol className={`grid gap-x-8 gap-y-3 ${className}`}>
      {spending.map(({ category, amountPaisa }, i) => (
        <li key={category} className="group flex items-center gap-3">
          <CategoryArt
            name={category}
            className="size-10 transition-transform duration-300 ease-spring group-hover:scale-115 group-hover:-rotate-6"
          />
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline justify-between gap-3 font-bold">
              {t(CATEGORIES[category].label)}
              <span className="font-display text-lg leading-tight tabular-nums">{t.taka(amountPaisa)}</span>
            </p>
            <span aria-hidden="true" className="mt-1 block h-3 overflow-hidden rounded-full bg-raised">
              <span
                className="fill-x block h-full rounded-full bg-leaf-deep"
                style={{ "--i": i, scale: `${amountPaisa / most} 1` } as CSSProperties}
              />
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}
