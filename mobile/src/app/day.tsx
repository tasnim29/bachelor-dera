import { router, useLocalSearchParams } from "expo-router";
import type { MonthMeals } from "@/features/meals/service";
import { DayControls } from "~/components/day-controls";
import { Button, Card, Problem, Row, Avatar, Screen, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";

/** For the manager: one person's meals on one day, from the month table. */
export default function EditDay() {
  const { t } = useLang();
  const { month, date, person } = useLocalSearchParams<{ month: string; date: string; person: string }>();
  const { data, error, reload } = useLoad<{ month: MonthMeals }>(`meals?month=${month}`);
  const index = data?.month.people.findIndex((p) => p.id === person) ?? -1;
  const who = data?.month.people[index];
  const day = data?.month.rows.find((r) => r.date === date)?.days[index];
  const long = t.date(date, { weekday: "long", day: "numeric", month: "long" });
  return (
    <Screen edges={["bottom"]}>
      <Problem>{error}</Problem>
      {who && day && (
        <Card>
          <Row>
            <Avatar name={who.name} image={who.image} />
            <Words size="title" style={{ flex: 1 }}>
              {who.name}
            </Words>
          </Row>
          <Words tone="muted">{long}</Words>
          <DayControls membershipId={who.id} date={date} label={long} day={day} big onSaved={reload} />
        </Card>
      )}
      <Button label={t("Done")} onPress={() => router.back()} />
    </Screen>
  );
}
