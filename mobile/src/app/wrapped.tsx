import { useLocalSearchParams } from "expo-router";
import { useState, type ReactNode } from "react";
import { Share, View } from "react-native";
import type { Award } from "@/features/money/wrapped";
import { CATEGORIES } from "@/features/money/kinds";
import { names, shareLines } from "@/features/money/wrapped-words";
import type { MyMess } from "@/features/mess/service";
import { MonthSwitch } from "~/components/month-switch";
import { Avatar, Button, Card, Hero, Problem, Row, Screen, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useColors } from "~/lib/theme";
import type { Money } from "~/lib/types";

/** The month in fun numbers, to share with the mess. */
export default function WrappedScreen() {
  const { t } = useLang();
  const c = useColors();
  const params = useLocalSearchParams<{ month?: string }>();
  const [month, setMonth] = useState(params.month ?? null);
  const { data, error } = useLoad<Money>(month ? `money?month=${month}` : "money");
  const me = useLoad<{ mess: MyMess | null }>("me");
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  const { wrapped: w, before, money } = data;
  const messName = me.data?.mess?.name ?? "";
  const monthName = t.date(`${w.month}-01`, { month: "long" });
  const thisMonth = money.today.slice(0, 7);
  const switcher = <MonthSwitch month={w.month} firstMonth={money.firstMonth} thisMonth={thisMonth} onChange={setMonth} />;

  if (w.meals === 0) {
    return (
      <Screen edges={["bottom"]}>
        <Card>
          <Words size="title">{t("Mess Wrapped")}</Words>
          <Words tone="muted">{t("Nothing to wrap up yet. Come back once the mess has eaten some meals.")}</Words>
        </Card>
        {switcher}
      </Screen>
    );
  }

  const rateChange = before && w.ratePaisa !== null ? w.ratePaisa - before.ratePaisa : null;
  const beforeName = before ? t.date(`${before.month}-01`, { month: "long" }) : "";
  const values = { mess: messName, month: monthName };
  const long = (date: string) => t.date(date, { weekday: "long", day: "numeric", month: "long" });

  return (
    <Screen edges={["bottom"]}>
      <Hero>
        <Words bold tone="onHero">
          {t("Mess Wrapped")}
        </Words>
        <Words size="title" tone="onHero">
          {w.soFar ? t("{mess} in {month} so far", values) : t("{mess} in {month}", values)}
        </Words>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 24, rowGap: 8 }}>
          {[
            [t("Meals eaten"), t.number(w.meals)],
            [t("Bazar"), t.taka(w.bazarPaisa)],
            [t("Meal rate"), t.taka(w.ratePaisa ?? 0)],
          ].map(([name, value]) => (
            <View key={name}>
              <Words bold tone="onHero">
                {name}
              </Words>
              <Words size="big" display tone="onHero">
                {value}
              </Words>
            </View>
          ))}
        </View>
      </Hero>

      {w.eater && (
        <Tile tint={c.peach} title={t("Khadok of the month")} award={w.eater}>
          <Words bold>{t(w.eater.value === 1 ? "{count} meal" : "{count} meals", { count: w.eater.value })}</Words>
        </Tile>
      )}
      {w.shopper && (
        <Tile tint={c.leaf} title={t("Bazar hero")} award={w.shopper}>
          <Words bold>
            {t(w.shopper.trips === 1 ? "{amount} of bazar in {count} trip" : "{amount} of bazar in {count} trips", { amount: t.taka(w.shopper.value), count: w.shopper.trips })}
          </Words>
        </Tile>
      )}
      {w.host && (
        <Tile tint={c.lemon} title={t("Host of the month")} award={w.host}>
          <Words bold>{t(w.host.value === 1 ? "{count} guest meal" : "{count} guest meals", { count: w.host.value })}</Words>
        </Tile>
      )}
      {w.battle && (
        <Tile tint={c.peach} title={t("Chicken or fish?")}>
          <Words size="title">{t("Team {name} wins", { name: t(CATEGORIES[w.battle[0].category].label) })}</Words>
          {w.battle.map((b) => (
            <Row key={b.category} style={{ justifyContent: "space-between" }}>
              <Words bold>{t(CATEGORIES[b.category].label)}</Words>
              <Words bold>{t.taka(b.amountPaisa)}</Words>
            </Row>
          ))}
        </Tile>
      )}
      {w.biggestBazar && (
        <Tile tint={c.leaf} title={t("Biggest bazar day")}>
          <Words size="title">{t.taka(w.biggestBazar.amountPaisa)}</Words>
          <Words bold>{long(w.biggestBazar.date)}</Words>
        </Tile>
      )}
      {w.busiestKitchen && (
        <Tile tint={c.lemon} title={t("Busiest kitchen day")}>
          <Words size="title">{t("{count} meals cooked", { count: w.busiestKitchen.meals })}</Words>
          <Words bold>{long(w.busiestKitchen.date)}</Words>
        </Tile>
      )}
      {rateChange !== null && (
        <Tile tint={c.peach} title={t("Meal rate")}>
          <Words size="title">
            {rateChange === 0
              ? t("Same as {month}", { month: beforeName })
              : rateChange < 0
                ? t("{amount} cheaper than {month}", { amount: t.taka(-rateChange), month: beforeName })
                : t("{amount} dearer than {month}", { amount: t.taka(rateChange), month: beforeName })}
          </Words>
        </Tile>
      )}
      {w.you && (
        <Tile tint={c.leaf} title={t("Your month")}>
          <Words size="title">{t(w.you.meals === 1 ? "{count} meal" : "{count} meals", { count: w.you.meals })}</Words>
          <Words bold>{t("{percent}% of the mess's meals. Number {rank} in the mess.", { percent: w.you.percent, rank: w.you.rank })}</Words>
        </Tile>
      )}

      <Button label={t("Share")} onPress={() => Share.share({ message: shareLines(w, messName, t).join("\n") }).catch(() => {})} />
      <Words size="small" tone="muted">
        {t("Take a screenshot to share it as a picture.")}
      </Words>
      {switcher}
    </Screen>
  );
}

function Tile({ tint, title, award, children }: { tint: string; title: string; award?: Award; children: ReactNode }) {
  const { t } = useLang();
  return (
    <Card tint={tint}>
      <Words bold size="small" style={{ letterSpacing: 1, textTransform: "uppercase" }}>
        {title}
      </Words>
      {award && (
        <Row>
          {award.people.slice(0, 3).map((p) => (
            <Avatar key={p.id} name={p.name} image={p.image} size={48} />
          ))}
          <Words size="big" display style={{ flex: 1 }}>
            {names(award.people, t)}
          </Words>
        </Row>
      )}
      {children}
    </Card>
  );
}
