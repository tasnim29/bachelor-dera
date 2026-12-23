import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { MAX_GUESTS, PLAN_DAYS, type Change, type Day } from "@/features/meals/day";
import type { MonthMeals, Upcoming } from "@/features/meals/service";
import { addDays } from "@/lib/dates";
import { Avatar, Button, Card, Hero, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { radius, useColors } from "~/lib/theme";

type Meals = { month: MonthMeals; upcoming: Upcoming };

export default function MealsScreen() {
  const { t } = useLang();
  const { data, error, loading, reload } = useLoad<Meals>("meals");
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
      <MonthTotals month={data.month} />
    </Screen>
  );
}

type ControlsProps = { membershipId: string; date: string; label: string; day: Day; big?: boolean; onSaved: () => void };

/** Lunch and dinner for one day, with guests on the big ones. Changes show at once and save in the background. */
function DayControls({ membershipId, date, label, day, big = false, onSaved }: ControlsProps) {
  const { t } = useLang();
  const { call } = useSession();
  const c = useColors();
  const [shown, setShown] = useState(day);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => setShown(day), [day]);

  async function change(next: Change) {
    const before = shown;
    setShown({ ...shown, ...next });
    setProblem(null);
    try {
      await call("meals/day", { method: "POST", body: { membershipId, date, change: next } });
      onSaved();
    } catch (e) {
      setShown(before);
      setProblem(problemText(e, t));
    }
  }

  const meals = [
    { meal: "lunch", guests: "guestLunch", name: t("Lunch"), tint: c.lemon },
    { meal: "dinner", guests: "guestDinner", name: t("Dinner"), tint: c.peach },
  ] as const;

  return (
    <View style={{ gap: 8 }}>
      <Row style={{ gap: big ? 12 : 8, alignItems: "stretch" }}>
        {meals.map(({ meal, guests, name, tint }) => {
          const on = shown[meal];
          const count = shown[guests];
          return (
            <View key={meal} style={{ flex: 1, borderRadius: radius.card, backgroundColor: on ? tint : c.raised, overflow: "hidden" }}>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${name}, ${label}`}
                onPress={() => change({ [meal]: !on })}
                style={({ pressed }) => ({ padding: big ? 16 : 10, alignItems: "center", gap: 6, transform: [{ scale: pressed ? 0.96 : 1 }] })}
              >
                <Words bold size={big ? "big" : "body"} style={{ textDecorationLine: on ? "none" : "line-through" }}>
                  {name}
                </Words>
                {big && (
                  <View style={{ borderRadius: radius.control, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: on ? c.leafDeep : c.surface }}>
                    <Words bold size="small" style={{ color: on ? c.surface : c.muted }}>
                      {on ? t("Eating") : t("Skipping")}
                    </Words>
                  </View>
                )}
              </Pressable>
              {big && (
                <Row style={{ justifyContent: "space-between", paddingHorizontal: 8, paddingBottom: 10, gap: 4 }}>
                  <Step label={t("One guest fewer")} sign="−" disabled={count === 0} onPress={() => change({ [guests]: count - 1 })} />
                  <View style={{ alignItems: "center" }}>
                    <Words size="small" bold>
                      {t("Guests")}
                    </Words>
                    <Words size="big" display>
                      {t.number(count)}
                    </Words>
                  </View>
                  <Step label={t("One more guest")} sign="+" disabled={count === MAX_GUESTS} onPress={() => change({ [guests]: count + 1 })} />
                </Row>
              )}
            </View>
          );
        })}
      </Row>
      <Problem>{problem}</Problem>
    </View>
  );
}

function Step({ label, sign, disabled, onPress }: { label: string; sign: string; disabled: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={{ width: 44, height: 44, borderRadius: radius.control, backgroundColor: c.surface, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.4 : 1 }}
    >
      <Words size="big" display>
        {sign}
      </Words>
    </Pressable>
  );
}

/** Turns meals off for a few days, such as a trip home. */
function GoingHome({ first, away, onSaved }: { first: string; away: Upcoming["away"]; onSaved: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  const c = useColors();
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

/** How many meals each person has eaten this month. The day by day table stays on the website. */
function MonthTotals({ month }: { month: MonthMeals }) {
  const { t } = useLang();
  const c = useColors();
  return (
    <Card>
      <Words size="title">{t.date(`${month.month}-01`, { month: "long", year: "numeric" })}</Words>
      <Row style={{ justifyContent: "space-between" }}>
        <Words bold>{t("Everyone")}</Words>
        <Words size="big" display>
          {t.number(month.total)}
        </Words>
      </Row>
      {month.people.map((p) => (
        <Row key={p.id} style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 }}>
          <Avatar name={p.name} image={p.image} size={36} />
          <Words bold style={{ flex: 1 }}>
            {p.isYou ? t("You") : p.name}
          </Words>
          <Words size="big" display>
            {t.number(p.total)}
          </Words>
        </Row>
      ))}
      <Words size="small" tone="muted">
        {t("Wrong number on a past day? Ask your manager to change it.")}
      </Words>
    </Card>
  );
}

