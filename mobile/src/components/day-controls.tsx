import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { MAX_GUESTS, type Change, type Day } from "@/features/meals/day";
import { Problem, Row, Words, problemText } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { radius, useColors } from "~/lib/theme";
import { useResync } from "~/lib/use-resync";

type ControlsProps = { membershipId: string; date: string; label: string; day: Day; big?: boolean; onSaved: () => void };

/** Lunch and dinner for one day, with guests on the big ones. Changes show at once and save in the background. */
export function DayControls({ membershipId, date, label, day, big = false, onSaved }: ControlsProps) {
  const { t } = useLang();
  const { call } = useSession();
  const c = useColors();
  const resync = useResync();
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
      resync();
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

export function Step({ label, sign, disabled, onPress }: { label: string; sign: string; disabled: boolean; onPress: () => void }) {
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
