import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BasketArt, PlateArt, PotArt, WalletArt } from "@/components/art/food";
import { CategoryArt } from "@/components/art/small";
import { TableScene } from "@/components/art/table-scene";
import { textLink } from "@/components/ui/button";
import { Hero } from "@/components/ui/hero";
import { MonthNav } from "@/components/ui/month-nav";
import { Avatar } from "@/features/profile/avatar";
import type { T } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";
import { CATEGORIES } from "./kinds";
import { signedTaka } from "./rate-change-card";
import type { Person } from "./service";
import { ShareButton } from "./share-button";
import type { Award, Wrapped } from "./wrapped";

type Props = {
  messName: string;
  wrapped: Wrapped;
  firstMonth: string;
  thisMonth: string;
  /** Last month's rate and month, when there was one with meals. */
  before: { month: string; ratePaisa: number } | null;
};

const order = (i: number) => ({ "--i": i }) as CSSProperties;

/** "Rahim", "Rahim and Karim" or "Rahim, Karim and Salma". */
function names(people: Person[], t: T) {
  const all = people.map((p) => (p.isYou ? t("You") : p.name));
  return all.length === 1 ? all[0] : t("{a} and {b}", { a: all.slice(0, -1).join(", "), b: all.at(-1)! });
}

function Faces({ award }: { award: Award }) {
  return (
    <span className="flex -space-x-3">
      {award.people.slice(0, 3).map((p) => (
        <Avatar key={p.id} name={p.name} image={p.image} className="size-14 text-2xl ring-4 ring-surface" />
      ))}
    </span>
  );
}

function Tile({ i, tint, title, art, children }: { i: number; tint: string; title: string; art: ReactNode; children: ReactNode }) {
  return (
    <li style={order(i)} className="rise min-w-0">
      <div className={`card lift flex h-full items-start gap-4 p-5 ${tint}`}>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-extrabold tracking-wide uppercase">{title}</h2>
          <div className="mt-2">{children}</div>
        </div>
        <span aria-hidden="true" className="art shrink-0">
          {art}
        </span>
      </div>
    </li>
  );
}

export async function WrappedPage({ messName, wrapped: w, firstMonth, thisMonth, before }: Props) {
  const t = await getT();
  const monthName = t.date(`${w.month}-01`, { month: "long" });
  const big = "font-display text-3xl leading-tight font-extrabold break-words";
  const values = { mess: messName, month: monthName };

  if (w.meals === 0) {
    return (
      <div className="space-y-6">
        <section className="rise card bg-surface p-6">
          <h1 className="text-3xl font-bold">{t("Mess Wrapped")}</h1>
          <p className="mt-2 text-muted">{t("Nothing to wrap up yet. Come back once the mess has eaten some meals.")}</p>
          <div className="mt-4">
            <MonthNav path="/hisab/wrapped" month={w.month} firstMonth={firstMonth} thisMonth={thisMonth} />
          </div>
        </section>
      </div>
    );
  }

  const rateChange = before && w.ratePaisa !== null ? w.ratePaisa - before.ratePaisa : null;
  const beforeName = before ? t.date(`${before.month}-01`, { month: "long" }) : "";
  const lines = [
    t("{mess} in {month}: {meals} meals, {bazar} of bazar, meal rate {rate}.", {
      ...values,
      meals: w.meals,
      bazar: t.taka(w.bazarPaisa),
      rate: t.taka(w.ratePaisa ?? 0),
    }),
    w.eater && t("Khadok of the month: {names}, {count} meals", { names: names(w.eater.people, t), count: w.eater.value }),
    w.shopper && t("Bazar hero: {names}, {amount}", { names: names(w.shopper.people, t), amount: t.taka(w.shopper.value) }),
    w.host && t("Host of the month: {names}, {count} guest meals", { names: names(w.host.people, t), count: w.host.value }),
    w.battle && t("Team {name} wins", { name: t(CATEGORIES[w.battle[0].category].label) }),
    t("Made with Bachelor Dera"),
  ].filter(Boolean);

  let i = 0;
  return (
    <div className="space-y-6">
      <Hero id="wrapped-doodles" art={<TableScene className="w-full" />}>
        <p className="font-extrabold tracking-wide uppercase">{t("Mess Wrapped")}</p>
        <h1 className="mt-1 text-4xl leading-tight font-extrabold break-words sm:text-5xl">
          {w.soFar ? t("{mess} in {month} so far", values) : t("{mess} in {month}", values)}
        </h1>
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
          {[
            [t("Meals eaten"), t.number(w.meals)],
            [t("Bazar"), t.taka(w.bazarPaisa)],
            [t("Meal rate"), t.taka(w.ratePaisa ?? 0)],
          ].map(([name, value]) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="font-display text-3xl leading-tight font-extrabold">{value}</dd>
            </div>
          ))}
        </dl>
      </Hero>

      <ul className="grid gap-4 sm:grid-cols-2">
        {w.eater && (
          <Tile i={i++} tint="bg-peach" title={t("Khadok of the month")} art={<PlateArt className="size-16" />}>
            <Faces award={w.eater} />
            <p className={`mt-2 ${big}`}>{names(w.eater.people, t)}</p>
            <p className="font-semibold">{t(w.eater.value === 1 ? "{count} meal" : "{count} meals", { count: w.eater.value })}</p>
          </Tile>
        )}
        {w.shopper && (
          <Tile i={i++} tint="bg-leaf" title={t("Bazar hero")} art={<BasketArt className="size-16" />}>
            <Faces award={w.shopper} />
            <p className={`mt-2 ${big}`}>{names(w.shopper.people, t)}</p>
            <p className="font-semibold">
              {t(w.shopper.trips === 1 ? "{amount} of bazar in {count} trip" : "{amount} of bazar in {count} trips", {
                amount: t.taka(w.shopper.value),
                count: w.shopper.trips,
              })}
            </p>
          </Tile>
        )}
        {w.host && (
          <Tile i={i++} tint="bg-lemon" title={t("Host of the month")} art={<PotArt className="size-16" />}>
            <Faces award={w.host} />
            <p className={`mt-2 ${big}`}>{names(w.host.people, t)}</p>
            <p className="font-semibold">
              {t(w.host.value === 1 ? "{count} guest meal" : "{count} guest meals", { count: w.host.value })}
            </p>
          </Tile>
        )}
        {w.battle && (
          <Tile
            i={i++}
            tint="bg-peach"
            title={t("Chicken or fish?")}
            art={<CategoryArt name={w.battle[0].category} className="size-16" />}
          >
            <p className={big}>{t("Team {name} wins", { name: t(CATEGORIES[w.battle[0].category].label) })}</p>
            <ol className="mt-2 space-y-1">
              {w.battle.map((c) => (
                <li key={c.category} className="flex justify-between gap-3 font-semibold">
                  <span>{t(CATEGORIES[c.category].label)}</span>
                  <span className="tabular-nums">{t.taka(c.amountPaisa)}</span>
                </li>
              ))}
            </ol>
          </Tile>
        )}
        {w.biggestBazar && (
          <Tile i={i++} tint="bg-leaf" title={t("Biggest bazar day")} art={<BasketArt className="size-16" />}>
            <p className={big}>{t.taka(w.biggestBazar.amountPaisa)}</p>
            <p className="font-semibold">{t.date(w.biggestBazar.date, { weekday: "long", day: "numeric", month: "long" })}</p>
          </Tile>
        )}
        {w.busiestKitchen && (
          <Tile i={i++} tint="bg-lemon" title={t("Busiest kitchen day")} art={<PotArt className="size-16" />}>
            <p className={big}>{t("{count} meals cooked", { count: w.busiestKitchen.meals })}</p>
            <p className="font-semibold">{t.date(w.busiestKitchen.date, { weekday: "long", day: "numeric", month: "long" })}</p>
          </Tile>
        )}
        {rateChange !== null && (
          <Tile i={i++} tint="bg-peach" title={t("Meal rate")} art={<WalletArt className="size-16" />}>
            <p className={big}>
              {rateChange === 0
                ? t("Same as {month}", { month: beforeName })
                : rateChange < 0
                  ? t("{amount} cheaper than {month}", { amount: t.taka(-rateChange), month: beforeName })
                  : t("{amount} dearer than {month}", { amount: t.taka(rateChange), month: beforeName })}
            </p>
            <p className="font-semibold">{signedTaka(rateChange, t)}</p>
            <Link href={`/hisab?month=${w.month}#rate-change-title`} className={textLink}>
              {t("See why")}
            </Link>
          </Tile>
        )}
        {w.you && (
          <Tile i={i++} tint="bg-leaf" title={t("Your month")} art={<PlateArt className="size-16" />}>
            <p className={big}>{t(w.you.meals === 1 ? "{count} meal" : "{count} meals", { count: w.you.meals })}</p>
            <p className="font-semibold">
              {t("{percent}% of the mess's meals. Number {rank} in the mess.", { percent: w.you.percent, rank: w.you.rank })}
            </p>
          </Tile>
        )}
      </ul>

      <section className="rise card flex flex-wrap items-center justify-between gap-4 bg-surface p-5">
        <p className="text-muted">{t("Take a screenshot to share it as a picture.")}</p>
        <div className="flex flex-wrap items-center gap-5">
          <MonthNav path="/hisab/wrapped" month={w.month} firstMonth={firstMonth} thisMonth={thisMonth} />
          <ShareButton text={lines.join("\n")} />
        </div>
      </section>
    </div>
  );
}
