import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { mealCount, PLAN_DAYS } from "@/features/meals/day";
import type { MonthMeals, Upcoming } from "@/features/meals/service";
import { addDays } from "@/lib/dates";
import { DayControls, Step } from "~/components/day-controls";
import { MonthSwitch } from "~/components/month-switch";
import { Avatar, Button, Card, Hero, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { useResync } from "~/lib/use-resync";
import { radius, useColors } from "~/lib/theme";

type Meals = { month: MonthMeals; upcoming: Upcoming };

export default function MealsScreen() {
  const { t } = useLang();
  const [month, setMonth] = useState<string | null>(null);
  const { data, error, loading, reload } = useLoad<Meals>(month ? `meals?month=${month}` : "meals");
  const long = (date: string) => t.date(date, { weekday: "long", day: "numeric", month: "long" });
  if (!data) {
    return (
      <Screen refreshing={loading} onRefresh={reload}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  const { membershipId, days, away } = data.upcoming;
  const [today, tomorrow, ...later] = days;
  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Problem>{error}</Problem>
      <Hero>
        <Words size="big" display tone="onHero">
          {t("Cook for today")}
        </Words>
        <Row style={{ gap: 24 }}>
          {[
            [t("Lunch"), today.lunches],
            [t("Dinner"), today.dinners],
          ].map(([name, count]) => (
            <View key={name}>
              <Words size="huge" tone="onHero">
                {t.number(Number(count))}
              </Words>
              <Words bold tone="onHero">
                {name}
              </Words>
            </View>
          ))}
        </Row>
        <Words tone="onHero">{t("{day}: {lunches} lunch, {dinners} dinner", { day: t("Tomorrow"), lunches: t.number(tomorrow.lunches), dinners: t.number(tomorrow.dinners) })}</Words>
      </Hero>

      {[today, tomorrow].map(({ date, mine }, i) => (
        <Card key={date}>
          <Words size="title">{i ? t("Tomorrow") : t("Today")}</Words>
          <Words tone="muted">{long(date)}</Words>
          <DayControls membershipId={membershipId} date={date} label={long(date)} day={mine} big onSaved={reload} />
        </Card>
      ))}

      <Card>
        <Words size="title">{t("Later this week")}</Words>
        {later.map(({ date, mine }) => (
          <Row key={date} style={{ alignItems: "flex-start" }}>
            <View style={{ width: 64, paddingTop: 8 }}>
              <Words bold>{t.date(date, { weekday: "short" })}</Words>
              <Words size="small" tone="muted">
                {t.date(date, { day: "numeric", month: "short" })}
              </Words>
            </View>
            <View style={{ flex: 1 }}>
              <DayControls membershipId={membershipId} date={date} label={long(date)} day={mine} onSaved={reload} />
            </View>
          </Row>
        ))}
      </Card>

      <GoingHome first={today.date} away={away} onSaved={reload} />
      <MonthTable month={data.month} thisMonth={today.date.slice(0, 7)} onMonth={setMonth} />
    </Screen>
  );
}

/** Turns meals off for a few days, such as a trip home. */
function GoingHome({ first, away, onSaved }: { first: string; away: Upcoming["away"]; onSaved: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  const c = useColors();
  const resync = useResync();
  const last = addDays(first, PLAN_DAYS);
  const [from, setFrom] = useState(addDays(first, 1));
  const [to, setTo] = useState(addDays(first, 3));
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const short = (date: string) => t.date(date, { weekday: "short", day: "numeric", month: "short" });
  const text = (a: string, b: string) => (a === b ? short(a) : t("{from} to {to}", { from: short(a), to: short(b) }));

  async function save(body: { from: string; to: string; eating: "yes" | "no" }) {
    setBusy(true);
    setProblem(null);
    try {
      await call("meals/range", { method: "POST", body });
      onSaved();
      resync();
    } catch (e) {
      setProblem(problemText(e, t));
    } finally {
      setBusy(false);
    }
  }

  const pick = (label: string, value: string, set: (date: string) => void, min: string) => (
    <View style={{ gap: 6 }}>
      <Words bold>{label}</Words>
      <Row style={{ backgroundColor: c.surface, borderRadius: radius.control, padding: 4, justifyContent: "space-between" }}>
        <Step label={t("One day earlier")} sign="‹" disabled={value <= min} onPress={() => set(addDays(value, -1))} />
        <Words bold>{short(value)}</Words>
        <Step label={t("One day later")} sign="›" disabled={value >= last} onPress={() => set(addDays(value, 1))} />
      </Row>
    </View>
  );

  return (
    <Card tint={c.lemon}>
      <Words size="title">{t("Going home?")}</Words>
      {pick(t("First day"), from, (d) => {
        setFrom(d);
        if (to < d) setTo(d);
      }, first)}
      {pick(t("Last day"), to, setTo, from)}
      <Problem>{problem}</Problem>
      <Button label={t("Turn my meals off")} busy={busy} onPress={() => save({ from, to, eating: "no" })} />
      {away.length > 0 && (
        <View style={{ gap: 8, marginTop: 4 }}>
          <Words bold>{t("Days with no meals")}</Words>
          {away.map((period) => (
            <Row key={period.from} style={{ justifyContent: "space-between" }}>
              <Words style={{ flex: 1 }}>{text(period.from, period.to)}</Words>
              <Button small kind="quiet" label={t("Turn on")} onPress={() => save({ ...period, eating: "yes" })} />
            </Row>
          ))}
        </View>
      )}
    </Card>
  );
}

/** Everyone's meals, one row a day, newest first. The manager taps a number to change it. */
function MonthTable({ month, thisMonth, onMonth }: { month: MonthMeals; thisMonth: string; onMonth: (month: string) => void }) {
  const { t } = useLang();
  const c = useColors();
  const cell = { width: 64, alignItems: "center" as const, justifyContent: "center" as const, minHeight: 44 };
  return (
    <Card>
      <Words size="title">{t.date(`${month.month}-01`, { month: "long", year: "numeric" })}</Words>
      <MonthSwitch month={month.month} firstMonth={month.firstMonth} thisMonth={thisMonth} onChange={onMonth} />
      <Words size="small" tone="muted">
        {month.canEdit ? t("Tap a number to change it. Changes you make for others are recorded.") : t("Wrong number on a past day? Ask your manager to change it.")}
      </Words>
      <ScrollView horizontal accessibilityLabel={t("Meals by day")}>
        <View>
          <Row style={{ gap: 0, borderBottomWidth: 2, borderBottomColor: c.line, paddingBottom: 6 }}>
            <View style={[cell, { width: 76, alignItems: "flex-start" }]}>
              <Words bold>{t("Day")}</Words>
            </View>
            {month.people.map((p) => (
              <View key={p.id} style={[cell, { gap: 2 }]}>
                <Avatar name={p.name} image={p.image} size={28} />
                <Words size="small" bold style={{ maxWidth: 60 }}>
                  {p.isYou ? t("You") : p.name.split(" ")[0]}
                </Words>
                <Words size="big" display>
                  {t.number(p.total)}
                </Words>
              </View>
            ))}
            <View style={cell}>
              <Words size="small">{t("Everyone")}</Words>
              <Words size="big" display>
                {t.number(month.total)}
              </Words>
            </View>
          </Row>
          {month.rows.map((row) => (
            <Row key={row.date} style={{ gap: 0, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <View style={[cell, { width: 76, alignItems: "flex-start" }]}>
                <Words bold>{`${t.date(row.date, { day: "numeric" })} `}<Words size="small" tone="muted">{t.date(row.date, { weekday: "short" })}</Words></Words>
              </View>
              {month.people.map((p, i) => {
                const day = row.days[i];
                if (!day) {
                  return (
                    <View key={p.id} style={cell} accessibilityLabel={t("Not here yet")}>
                      <Words tone="muted">–</Words>
                    </View>
                  );
                }
                const count = mealCount(day);
                const text = (
                  <Words bold size="big" tone={count ? "ink" : "muted"}>
                    {t.number(count)}
                  </Words>
                );
                return month.canEdit ? (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${p.name}, ${t.date(row.date, { weekday: "long", day: "numeric", month: "long" })}. ${t("Change")}`}
                    onPress={() => router.push({ pathname: "/day", params: { month: month.month, date: row.date, person: p.id } })}
                    style={({ pressed }) => [cell, { borderRadius: radius.control, backgroundColor: pressed ? c.peach : "transparent" }]}
                  >
                    <View style={{ borderBottomWidth: 2, borderBottomColor: c.accent, borderStyle: "dotted" }}>{text}</View>
                  </Pressable>
                ) : (
                  <View key={p.id} style={cell}>
                    {text}
                  </View>
                );
              })}
              <View style={cell}>
                <Words tone="muted">{t.number(row.total)}</Words>
              </View>
            </Row>
          ))}
        </View>
      </ScrollView>
    </Card>
  );
}
