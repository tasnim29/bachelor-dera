import type { CSSProperties } from "react";
import { PotArt } from "@/components/art/food";
import { CategoryArt } from "@/components/art/small";
import { getT } from "@/lib/i18n/server";
import type { RateChange } from "./rate-change";
import { describeRateChange, signedTaka, type RateRow } from "./rate-change-words";

const art = (key: RateRow["key"]) =>
  key === "meals" ? <PotArt className="size-11" /> : key === "rest" ? <span className="block size-11" /> : <CategoryArt name={key} className="size-11" />;

type Props = { change: RateChange; month: string; previous: string; soFar: boolean };

/** Why the meal rate went up or down since last month. Compares numbers only, never people. */
export async function RateChangeCard({ change, month, previous, soFar }: Props) {
  const t = await getT();
  const { title, summary, rows, note } = describeRateChange(change, month, previous, soFar, t);

  return (
    <section aria-labelledby="rate-change-title" className="rise card bg-surface p-4 sm:p-6">
      <h2 id="rate-change-title" className="text-2xl font-bold">
        {title}
      </h2>
      <p className="mt-1 text-muted">{summary}</p>
      {change.changePaisa !== 0 && (
        <p className={`mt-3 font-display text-4xl font-extrabold ${change.changePaisa > 0 ? "text-danger" : "text-leaf-deep"}`}>
          {signedTaka(change.changePaisa, t)}
        </p>
      )}
      {rows.length > 0 && (
        <>
          <h3 className="mt-4 font-bold">{t("What each part added to every meal:")}</h3>
          <ul className="divide-y-2 divide-line">
            {rows.map((row, i) => (
              <li key={row.key} style={{ "--i": i } as CSSProperties} className="rise flex items-start gap-3 py-3">
                <span aria-hidden="true" className="shrink-0">
                  {art(row.key)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline justify-between gap-3 font-bold">
                    <span className="break-words">{row.name}</span>
                    <span
                      className={`shrink-0 font-display text-xl leading-tight tabular-nums ${row.effect > 0 ? "text-danger" : "text-leaf-deep"}`}
                    >
                      {signedTaka(row.effect, t)}
                    </span>
                  </p>
                  {row.lines.map((line) => (
                    <p key={line} className="text-sm text-muted">
                      {line}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-sm text-muted">{note}</p>
    </section>
  );
}
