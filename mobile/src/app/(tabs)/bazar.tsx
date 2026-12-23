import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import type { Schedule } from "@/features/money/duties";
import { CATEGORIES } from "@/features/money/kinds";
import type { MoneyMonth } from "@/features/money/service";
import { MonthSwitch } from "~/components/month-switch";
import { Avatar, Button, Card, Hero, Problem, Row, Screen, Words, useLoad } from "~/components/ui";
import type { Money } from "~/lib/types";
import { useLang } from "~/lib/lang";
import { useColors } from "~/lib/theme";

export default function BazarScreen() {
  const { t } = useLang();
  const c = useColors();
  const [month, setMonth] = useState<string | null>(null);
  const money = useLoad<Money>(month ? `money?month=${month}` : "money");
  const schedule = useLoad<Schedule>("schedule");
  const reload = () => {
    money.reload();
    schedule.reload();
  };
  const data = money.data?.money;
  if (!data) {
    return (
      <Screen refreshing={money.loading} onRefresh={reload}>
        <Problem>{money.error}</Problem>
      </Screen>
    );
  }
  const { trips, people, today } = data;
  const thisMonth = today.slice(0, 7);
  const monthName = t.date(`${data.month}-01`, { month: "long" });
  const rate = money.data?.hisab.ratePaisa ?? null;
  return (
    <Screen refreshing={money.loading} onRefresh={reload}>
      <Problem>{money.error}</Problem>
      <Hero>
        <Words size="big" display tone="onHero">
          {t("{month} bazar", { month: monthName })}
        </Words>
        <Words size="huge" tone="onHero">
          {t.taka(data.bazarPaisa)}
        </Words>
        <Words bold tone="onHero">
          {rate === null || !data.bazarPaisa ? t("Add what you buy to see the meal rate.") : t("{amount} a meal so far", { amount: t.taka(rate) })}
        </Words>
        <Button label={t("Add bazar")} onPress={() => router.push({ pathname: "/add-bazar", params: { month: data.month } })} />
      </Hero>

      {data.month === thisMonth && schedule.data && <DutyList schedule={schedule.data} />}

      {data.byCategory.length > 0 && (
        <Card>
          <Words size="title">{t("Where the money went")}</Words>
          {data.byCategory.map(({ category, amountPaisa }) => (
            <View key={category} style={{ gap: 4 }}>
              <Row style={{ justifyContent: "space-between" }}>
                <Words bold>{t(CATEGORIES[category].label)}</Words>
                <Words bold>{t.taka(amountPaisa)}</Words>
              </Row>
              <View style={{ height: 10, borderRadius: 5, backgroundColor: c.raised, overflow: "hidden" }}>
                <View style={{ width: `${Math.max(3, (amountPaisa / data.bazarPaisa) * 100)}%`, height: 10, backgroundColor: c.accent }} />
              </View>
            </View>
          ))}
        </Card>
      )}

      <Words size="title">{t.date(`${data.month}-01`, { month: "long", year: "numeric" })}</Words>
      <MonthSwitch month={data.month} firstMonth={data.firstMonth} thisMonth={thisMonth} onChange={setMonth} />
      {trips.length === 0 && (
        <Card>
          <Words bold size="big">
            {t("No bazar written down for {month} yet.", { month: monthName })}
          </Words>
        </Card>
      )}
      {trips.map((trip) => {
        const shopper = people.find((p) => p.id === trip.shopperId);
        return (
          <Card key={trip.id}>
            <Row>
              {shopper && <Avatar name={shopper.name} image={shopper.image} />}
              <View style={{ flex: 1 }}>
                <Words bold size="big">
                  {t.date(trip.date, { weekday: "short", day: "numeric", month: "short" })}
                </Words>
                <Words tone="muted">{shopper?.isYou ? t("You went") : t("{name} went", { name: shopper?.name ?? "" })}</Words>
              </View>
              <Words size="big" display>
                {t.taka(trip.totalPaisa)}
              </Words>
            </Row>
            {trip.items.map(({ category, name, amountPaisa, quantityMilli }, i) => {
              const { label, unit } = CATEGORIES[category];
              return (
                <Row key={i} style={{ justifyContent: "space-between" }}>
                  <Words style={{ flex: 1 }}>
                    {name ?? t(label)}
                    {quantityMilli ? `  ${t.number(quantityMilli / 1000)} ${unit ? t(unit) : ""}` : ""}
                  </Words>
                  <Words bold>{t.taka(amountPaisa)}</Words>
                </Row>
              );
            })}
            {(trip.paidFrom === "shopper" || trip.canEdit) && (
              <Row style={{ justifyContent: "space-between" }}>
                {trip.paidFrom === "shopper" ? (
                  <View style={{ backgroundColor: c.leaf, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
                    <Words bold size="small">
                      {t(shopper?.isYou ? "Paid by you" : "Paid by them")}
                    </Words>
                  </View>
                ) : (
                  <View />
                )}
                {trip.canEdit && (
                  <Button small kind="quiet" label={t("Edit")} onPress={() => router.push({ pathname: "/add-bazar", params: { month: data.month, id: trip.id } })} />
                )}
              </Row>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

/** Whose bazar day it is today and the next few days. The manager makes the schedule on the website. */
function DutyList({ schedule }: { schedule: Schedule }) {
  const { t } = useLang();
  const c = useColors();
  const duties = schedule.months.flatMap((m) => m.duties).filter((d) => d.date >= schedule.today).slice(0, 5);
  const name = schedule.months[0] ? t.date(`${schedule.months[0].month}-01`, { month: "long" }) : "";
  return (
    <Card tint={c.leaf}>
      <Words size="title">{t("Whose bazar day?")}</Words>
      {duties.length === 0 && (
        <Words tone="muted">
          {schedule.isManager ? t("Share out {month}'s bazar days equally between everyone.", { month: name }) : t("Your manager hasn't made a schedule for {month} yet.", { month: name })}
        </Words>
      )}
      {duties.map((duty) => {
        const person = schedule.people.find((p) => p.id === duty.membershipId);
        return (
          <Row key={duty.date}>
            <View style={{ width: 96 }}>
              <Words bold>{duty.date === schedule.today ? t("Today") : t.date(duty.date, { weekday: "short", day: "numeric" })}</Words>
            </View>
            {person && <Avatar name={person.name} image={person.image} size={32} />}
            <Words bold style={{ flex: 1 }}>
              {person ? (person.isYou ? t("You") : person.name) : t("nobody")}
            </Words>
          </Row>
        );
      })}
      <Button small kind="quiet" label={duties.length || !schedule.isManager ? t("See the schedule") : t("Make a schedule")} onPress={() => router.push("/schedule")} />
    </Card>
  );
}
