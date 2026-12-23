import { useState } from "react";
import { Pressable, View } from "react-native";
import { shortName } from "@/features/mess/names";
import type { Schedule } from "@/features/money/duties";
import type { Duty } from "@/features/money/turns";
import { eachDay, lastDayOf } from "@/lib/dates";
import { Choice, Choices, PeoplePicker, who } from "~/components/form";
import { Avatar, Button, Card, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { radius, useColors } from "~/lib/theme";
import { useResync } from "~/lib/use-resync";

// Any Sunday to Saturday, for the names.
const WEEK = eachDay("2026-01-04", "2026-01-10");

/** Whose bazar day it is, for this month and the next. The manager makes the schedule and swaps days. */
export default function ScheduleScreen() {
  const { t } = useLang();
  const c = useColors();
  const { data, error, loading, reload } = useLoad<Schedule>("schedule");
  const [tab, setTab] = useState(0);
  const [picked, setPicked] = useState<Duty | null>(null);
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  const { today, isManager, people, months } = data;
  const { month, duties } = months[tab];
  const first = `${month}-01`;
  const fromToday = tab === 0;
  const name = t.date(first, { month: "long" });
  const names = people.map((p) => p.name);
  const start = new Date(`${first}T00:00:00Z`).getUTCDay();
  const days = eachDay(first, lastDayOf(month));
  const cells: (string | null)[] = [...Array<null>(start).fill(null), ...days];

  return (
    <Screen edges={["bottom"]} refreshing={loading} onRefresh={reload}>
      <Row style={{ backgroundColor: c.raised, borderRadius: radius.control, padding: 4, gap: 4 }}>
        {months.map((m, i) => (
          <Pressable
            key={m.month}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === tab }}
            onPress={() => {
              setTab(i);
              setPicked(null);
            }}
            style={{ flex: 1, minHeight: 44, borderRadius: radius.control - 4, alignItems: "center", justifyContent: "center", backgroundColor: i === tab ? c.surface : "transparent" }}
          >
            <Words bold>{t.date(`${m.month}-01`, { month: "long" })}</Words>
          </Pressable>
        ))}
      </Row>

      {duties.length === 0 ? (
        <Card>
          <Words tone="muted">
            {isManager ? t("Share out {month}'s bazar days equally between everyone.", { month: name }) : t("Your manager hasn't made a schedule for {month} yet.", { month: name })}
          </Words>
        </Card>
      ) : (
        <Card>
          <View style={{ flexDirection: "row" }}>
            {WEEK.map((day) => (
              <Words key={day} size="small" bold tone="muted" style={{ width: `${100 / 7}%`, textAlign: "center" }}>
                {t.date(day, { weekday: "short" })}
              </Words>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {cells.map((date, i) => {
              if (!date) return <View key={`gap${i}`} style={{ width: `${100 / 7}%` }} />;
              const duty = duties.find((d) => d.date === date);
              const person = people.find((p) => p.id === duty?.membershipId);
              const canSwap = duty && isManager && date >= today;
              const label = `${t.date(date, { weekday: "long", day: "numeric", month: "long" })}: ${person ? (person.isYou ? t("you") : person.name) : t("nobody")}`;
              return (
                <View key={date} style={{ width: `${100 / 7}%`, padding: 2 }}>
                  <Pressable
                    accessibilityRole={canSwap ? "button" : undefined}
                    accessibilityLabel={canSwap ? `${label}. ${t("Change")}` : label}
                    disabled={!canSwap}
                    onPress={() => duty && setPicked(duty)}
                    style={{
                      minHeight: 72,
                      borderRadius: 10,
                      alignItems: "center",
                      paddingVertical: 4,
                      gap: 2,
                      backgroundColor: person?.isYou ? c.peach : c.raised,
                      opacity: date < today ? 0.55 : 1,
                      borderWidth: date === today || picked?.date === date ? 3 : 0,
                      borderColor: c.accent,
                    }}
                  >
                    <Words size="small" bold>
                      {t.number(Number(date.slice(8)))}
                    </Words>
                    {person && (
                      <>
                        <Avatar name={person.name} image={person.image} size={26} />
                        <Words size="small" style={{ fontSize: 10, lineHeight: 13 }}>
                          {person.isYou ? t("You") : shortName(person.name, names)}
                        </Words>
                      </>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
          {isManager && <Words size="small" tone="muted">{t("Tap a day to give it to someone else.")}</Words>}
        </Card>
      )}

      {picked && <Swap duty={picked} people={people} onDone={() => { setPicked(null); reload(); }} />}

      {duties.length > 0 && (
        <Card>
          {people.map((person) => {
            const mine = duties.filter((d) => d.membershipId === person.id);
            const next = mine.find((d) => d.date >= today);
            return (
              <Row key={person.id}>
                <Avatar name={person.name} image={person.image} size={36} />
                <View style={{ flex: 1 }}>
                  <Words bold>{who(person, t)}</Words>
                  {next && (
                    <Words size="small" tone="muted">
                      {next.date === today ? t("Today") : t("Next {date}", { date: t.date(next.date, { weekday: "short", day: "numeric", month: "short" }) })}
                    </Words>
                  )}
                </View>
                <Words bold>{t(mine.length === 1 ? "{count} day" : "{count} days", { count: mine.length })}</Words>
              </Row>
            );
          })}
        </Card>
      )}

      {isManager && (
        <MakeSchedule
          key={month}
          month={month}
          people={people}
          days={eachDay(fromToday ? today : first, lastDayOf(month)).length}
          fromToday={fromToday}
          replacing={duties.length > 0}
          onDone={reload}
        />
      )}
    </Screen>
  );
}

function Swap({ duty, people, onDone }: { duty: Duty; people: Schedule["people"]; onDone: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  const resync = useResync();
  const c = useColors();
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <Card tint={c.lemon}>
      <Words size="big" display>
        {t.date(duty.date, { weekday: "long", day: "numeric", month: "long" })}
      </Words>
      <Words tone="muted">{t("Who does the bazar this day?")}</Words>
      {people.map((person) => {
        const current = person.id === duty.membershipId;
        return (
          <Pressable
            key={person.id}
            accessibilityRole="button"
            accessibilityState={{ selected: current }}
            onPress={async () => {
              try {
                await call("schedule/day", { method: "POST", body: { date: duty.date, membershipId: person.id } });
                resync();
                onDone();
              } catch (e) {
                setProblem(problemText(e, t));
              }
            }}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 10, borderRadius: radius.control, borderWidth: 2, borderColor: current ? c.accent : c.line, backgroundColor: current ? c.peach : c.surface }}
          >
            <Avatar name={person.name} image={person.image} size={34} />
            <Words bold style={{ flex: 1 }}>
              {who(person, t)}
            </Words>
            {current && <Words size="small" bold>{t("Now")}</Words>}
          </Pressable>
        );
      })}
      <Problem>{problem}</Problem>
    </Card>
  );
}

type MakeProps = { month: string; people: Schedule["people"]; days: number; replacing: boolean; fromToday: boolean; onDone: () => void };

function MakeSchedule({ month, people, days, replacing, fromToday, onDone }: MakeProps) {
  const { t } = useLang();
  const { call } = useSession();
  const resync = useResync();
  const [chosen, setChosen] = useState(() => people.map((p) => p.id));
  const [inARow, setInARow] = useState(1);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const each = chosen.length ? Math.floor(days / chosen.length) : 0;
  const even = chosen.length > 0 && days % chosen.length === 0;
  const name = t.date(`${month}-01`, { month: "long" });

  async function save() {
    setBusy(true);
    setProblem(null);
    try {
      await call("schedule", { method: "POST", body: { month, memberIds: chosen, inARow } });
      resync();
      onDone();
    } catch (e) {
      setProblem(problemText(e, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Words size="title">{t("Share out {month}'s bazar", { month: name })}</Words>
      <Words bold>{t("Who takes turns?")}</Words>
      <PeoplePicker people={people} chosen={chosen} onChange={setChosen} />
      <Words bold>{t("Days in a row for each person")}</Words>
      <Choices>
        {[1, 2, 3, 5].map((n) => (
          <Choice key={n} on={inARow === n} label={t.number(n)} onPress={() => setInARow(n)} />
        ))}
      </Choices>
      <Words bold>
        {chosen.length
          ? t(fromToday ? "{days} days left: {each} each" : "{days} days: {each} each", {
              days,
              each: even ? t(each === 1 ? "{count} day" : "{count} days", { count: each }) : t("{low} or {high} days", { low: each, high: each + 1 }),
            })
          : t("Choose who takes turns.")}
      </Words>
      {replacing && (
        <Words size="small" tone="muted">
          {t(fromToday ? "This replaces the schedule from today on, including any swaps." : "This replaces the schedule, including any swaps.")}
        </Words>
      )}
      <Problem>{problem}</Problem>
      <Button label={busy ? t("Saving…") : replacing ? t("Replace schedule") : t("Make schedule")} busy={busy} disabled={!chosen.length} onPress={save} />
    </Card>
  );
}
