// The mess's front page, as on the website: Wrapped, reminders, whose bazar day, today's meals and the month in numbers.
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { MonthMeals, Upcoming } from "@/features/meals/service";
import { balanceText } from "@/features/money/balance-words";
import type { Schedule } from "@/features/money/duties";
import { CATEGORIES } from "@/features/money/kinds";
import { turnsFrom } from "@/features/money/turns";
import { addDays, addMonths } from "@/lib/dates";
import { DayControls } from "~/components/day-controls";
import { Avatar, Button, Card, Row, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { allowReminders } from "~/lib/reminders";
import { read, write } from "~/lib/storage";
import { radius, useColors } from "~/lib/theme";
import type { Money } from "~/lib/types";
import { useResync } from "~/lib/use-resync";

export function Dashboard() {
  const meals = useLoad<{ upcoming: Upcoming; month: MonthMeals }>("meals");
  const money = useLoad<Money>("money");
  const schedule = useLoad<Schedule>("schedule");
  if (!meals.data || !money.data) return null;
  const reload = () => {
    meals.reload();
    money.reload();
  };
  return (
    <>
      <WrappedInvite money={money.data} />
      <ReminderPrompt />
      {schedule.data && <DutyToday schedule={schedule.data} money={money.data} />}
      <Today upcoming={meals.data.upcoming} onSaved={reload} />
      <Stats month={meals.data.month} money={money.data} />
      <WeekChart days={meals.data.upcoming.days} />
      <Eaters month={meals.data.month} />
      <Spending money={money.data} />
    </>
  );
}

function WrappedInvite({ money }: { money: Money }) {
  const { t } = useLang();
  const c = useColors();
  const today = money.money.today;
  const last = addMonths(today.slice(0, 7), -1);
  if (Number(today.slice(8)) > 7 || last < money.money.firstMonth) return null;
  const month = t.date(`${last}-01`, { month: "long" });
  return (
    <Card tint={c.lemon}>
      <Words size="big" display>
        {t("{month} is wrapped up", { month })}
      </Words>
      <Words>{t("See who ate the most, who did the most bazar, and more.")}</Words>
      <Button label={t("See {month} Wrapped", { month })} onPress={() => router.push({ pathname: "/wrapped", params: { month: last } })} />
    </Card>
  );
}

/** Asks once to turn reminders on. "No thanks" is remembered on this phone. */
function ReminderPrompt() {
  const { t } = useLang();
  const c = useColors();
  const resync = useResync();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    Promise.all([allowReminders(false), read("reminder-prompt")]).then(([on, dismissed]) => setShown(!on && !dismissed));
  }, []);
  if (!shown) return null;
  return (
    <Card tint={c.leaf}>
      <Words size="big" display>
        {t("Want a reminder?")}
      </Words>
      <Words tone="muted">{t("Before lunch and dinner, and when your bazar day comes up.")}</Words>
      <Row>
        <View style={{ flex: 1 }}>
          <Button
            small
            label={t("Turn on reminders")}
            onPress={async () => {
              if (await allowReminders(true)) {
                resync();
                setShown(false);
              }
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            small
            kind="quiet"
            label={t("No thanks")}
            onPress={() => {
              write("reminder-prompt", "no");
              setShown(false);
            }}
          />
        </View>
      </Row>
    </Card>
  );
}

function DutyToday({ schedule, money }: { schedule: Schedule; money: Money }) {
  const { t } = useLang();
  const c = useColors();
  const { today, isManager, people } = schedule;
  const dayName = (date: string) => t.date(date, { weekday: "long", day: "numeric", month: "short" });
  const turns = turnsFrom(schedule.months.flatMap((m) => m.duties), today);
  const person = (id?: string) => people.find((p) => p.id === id);
  const now = turns[0]?.days.includes(today) ? turns[0] : null;
  const shopper = person(now?.membershipId);
  const next = turns.find((turn) => turn !== now && person(turn.membershipId));
  const nextPerson = person(next?.membershipId);
  const mine = turns.find((turn) => turn !== now && person(turn.membershipId)?.isYou);
  const when = (date: string) => (date === addDays(today, 1) ? t("Tomorrow") : dayName(date));
  const spent = money.money.trips.filter((trip) => trip.date === today).reduce((sum, trip) => sum + trip.totalPaisa, 0);
  return (
    <Card tint={shopper?.isYou ? c.peach : c.surface}>
      <Words bold size="small" style={{ textTransform: "uppercase", letterSpacing: 1 }}>
        {t("On bazar now")}
      </Words>
      {shopper && now ? (
        <>
          <Row>
            <Avatar name={shopper.name} image={shopper.image} size={48} />
            <View style={{ flex: 1 }}>
              <Words size="big" display>
                {shopper.isYou ? t("It's you!") : shopper.name}
              </Words>
              <Words size="small" tone="muted">
                {now.days.length === 1
                  ? t("Just for today")
                  : t("Day {day} of {count}, until {date}", { day: now.days.indexOf(today) + 1, count: now.days.length, date: dayName(now.days.at(-1)!) })}
              </Words>
            </View>
          </Row>
          <Words bold>{spent ? t("{amount} of bazar added today", { amount: t.taka(spent) }) : t("No bazar added yet today")}</Words>
        </>
      ) : (
        <Words size="big" display>
          {t("Nobody is on bazar today")}
        </Words>
      )}
      {nextPerson && next && <Words bold>{`${t("Next")}: ${nextPerson.isYou ? t("you") : nextPerson.name}, ${when(next.days[0])}`}</Words>}
      {mine && <Words size="small">{`${t("Your next turn")}: ${when(mine.days[0])}`}</Words>}
      <Row>
        {shopper?.isYou && (
          <View style={{ flex: 1 }}>
            <Button small label={t("Add bazar")} onPress={() => router.push("/add-bazar")} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Button small kind="quiet" label={turns.length || !isManager ? t("See the schedule") : t("Make a schedule")} onPress={() => router.push("/schedule")} />
        </View>
      </Row>
    </Card>
  );
}

function Today({ upcoming, onSaved }: { upcoming: Upcoming; onSaved: () => void }) {
  const { t } = useLang();
  const today = upcoming.days[0];
  const label = t.date(today.date, { weekday: "long", day: "numeric", month: "long" });
  return (
    <Card>
      <Words size="title">{t("Are you eating today?")}</Words>
      <Words tone="muted">{t("Cooking for {lunches} at lunch, {dinners} at dinner", { lunches: today.lunches, dinners: today.dinners })}</Words>
      <DayControls membershipId={upcoming.membershipId} date={today.date} label={label} day={today.mine} big onSaved={onSaved} />
      <View style={{ alignItems: "flex-start" }}>
        <Button small kind="quiet" label={t("All meals")} onPress={() => router.navigate("/meals")} />
      </View>
    </Card>
  );
}

function Stat({ name, value, note, tint, href }: { name: string; value: string; note: string; tint: string; href?: "/hisab" | "/bazar" }) {
  const body: ReactNode = (
    <Card tint={tint}>
      <Words bold>{name}</Words>
      <Words size="title">{value}</Words>
      <Words size="small" bold>
        {note}
      </Words>
    </Card>
  );
  if (!href) return body;
  return (
    <Pressable accessibilityRole="link" onPress={() => router.navigate(href)}>
      {body}
    </Pressable>
  );
}

function Stats({ month, money }: { month: MonthMeals; money: Money }) {
  const { t } = useLang();
  const c = useColors();
  const { hisab } = money;
  const monthName = t.date(`${month.month}-01`, { month: "long" });
  const mine = month.people.find((p) => p.isYou);
  const balance = balanceText(hisab.you, t);
  const rate = hisab.ratePaisa;
  return (
    <>
      <Stat name={t("Your meals")} value={t.number(mine?.total ?? 0)} note={t("in {month} so far", { month: monthName })} tint={c.leaf} />
      <Stat
        name={t("{balance} so far", { balance: balance.words })}
        value={balance.amount ?? t.taka(0)}
        note={rate && money.money.bazarPaisa ? t("Meal rate {amount}", { amount: t.taka(rate) }) : t("See the hisab")}
        tint={c.peach}
        href="/hisab"
      />
      <Stat
        name={t("{month} bazar", { month: monthName })}
        value={t.taka(money.money.bazarPaisa)}
        note={rate && money.money.bazarPaisa ? t("{count} meals so far", { count: month.total }) : t("Add what you buy")}
        tint={c.lemon}
        href="/bazar"
      />
    </>
  );
}

/** How many meals the mess cooks each day this week. */
function WeekChart({ days }: { days: Upcoming["days"] }) {
  const { t } = useLang();
  const c = useColors();
  const most = Math.max(1, ...days.map((d) => d.lunches + d.dinners));
  return (
    <Card>
      <Words size="big" display>
        {t("Meals to cook this week")}
      </Words>
      <Row style={{ alignItems: "flex-end", gap: 6, height: 150 }}>
        {days.map((d) => {
          const total = d.lunches + d.dinners;
          return (
            <View key={d.date} style={{ flex: 1, alignItems: "center", gap: 4 }} accessibilityLabel={t("{day}: {lunches} lunch, {dinners} dinner", { day: t.date(d.date, { weekday: "long" }), lunches: d.lunches, dinners: d.dinners })}>
              <Words size="small" bold>
                {t.number(total)}
              </Words>
              <View style={{ width: "80%", height: Math.max(4, (total / most) * 100), borderRadius: 8, overflow: "hidden", backgroundColor: c.peach }}>
                <View style={{ flex: d.dinners || 0.0001, backgroundColor: c.accent }} />
                <View style={{ flex: d.lunches || 0.0001, backgroundColor: c.lemonDeep }} />
              </View>
              <Words size="small" tone="muted">
                {t.date(d.date, { weekday: "short" })}
              </Words>
            </View>
          );
        })}
      </Row>
      <Row>
        <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c.lemonDeep }} />
        <Words size="small">{t("Lunch")}</Words>
        <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c.accent }} />
        <Words size="small">{t("Dinner")}</Words>
      </Row>
    </Card>
  );
}

function Eaters({ month }: { month: MonthMeals }) {
  const { t } = useLang();
  const c = useColors();
  const people = [...month.people].sort((a, b) => b.total - a.total);
  const most = Math.max(1, ...people.map((p) => p.total));
  return (
    <Card>
      <Words size="big" display>
        {t("Who's eaten most in {month}?", { month: t.date(`${month.month}-01`, { month: "long" }) })}
      </Words>
      {people.map((p) => (
        <View key={p.id} style={{ gap: 4 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <Words bold>{p.isYou ? t("You") : p.name}</Words>
            <Words bold>{t.number(p.total)}</Words>
          </Row>
          <View style={{ height: 10, borderRadius: radius.control, backgroundColor: c.raised, overflow: "hidden" }}>
            <View style={{ width: `${Math.max(2, (p.total / most) * 100)}%`, height: 10, backgroundColor: p.isYou ? c.accent : c.leafDeep }} />
          </View>
        </View>
      ))}
    </Card>
  );
}

function Spending({ money }: { money: Money }) {
  const { t } = useLang();
  const c = useColors();
  const { byCategory, bazarPaisa } = money.money;
  if (!byCategory.length) return null;
  return (
    <Card>
      <Words size="big" display>
        {t("Where the bazar money went")}
      </Words>
      {byCategory.map(({ category, amountPaisa }) => (
        <View key={category} style={{ gap: 4 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <Words bold>{t(CATEGORIES[category].label)}</Words>
            <Words bold>{t.taka(amountPaisa)}</Words>
          </Row>
          <View style={{ height: 10, borderRadius: radius.control, backgroundColor: c.raised, overflow: "hidden" }}>
            <View style={{ width: `${Math.max(2, (amountPaisa / bazarPaisa) * 100)}%`, height: 10, backgroundColor: c.accent }} />
          </View>
        </View>
      ))}
    </Card>
  );
}
