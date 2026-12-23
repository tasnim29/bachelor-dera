import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { CATEGORIES, CATEGORY_KEYS, MAX_LINES, MAX_NAME, type Category } from "@/features/money/kinds";
import type { PaidFrom } from "@/features/money/service";
import { addDays, lastDayOf } from "@/lib/dates";
import { parseTaka } from "@/lib/money";
import { Button, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { confirm } from "~/lib/ask";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { radius, useColors, useFonts } from "~/lib/theme";
import type { Money } from "~/lib/types";

type Line = { key: number; category: Category; name: string; amount: string; quantity: string };

/** Adds a bazar trip, or changes one when opened with its id. */
export default function AddBazar() {
  const { month, id } = useLocalSearchParams<{ month?: string; id?: string }>();
  const { data, error } = useLoad<Money>(month ? `money?month=${month}` : "money");
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  return <TripForm money={data.money} id={id ?? null} />;
}

function TripForm({ money, id }: { money: Money["money"]; id: string | null }) {
  const { t } = useLang();
  const { call } = useSession();
  const c = useColors();
  const f = useFonts();
  const trip = id ? money.trips.find((x) => x.id === id) : undefined;
  const { people, myId, isManager, usesDeposits, today } = money;
  const latest = money.month === today.slice(0, 7) ? today : lastDayOf(money.month);
  const [date, setDate] = useState(trip?.date ?? latest);
  const [shopperId, setShopperId] = useState(trip?.shopperId ?? myId);
  const [paidFrom, setPaidFrom] = useState<PaidFrom>(trip?.paidFrom ?? "mess");
  const nextKey = useRef(trip?.items.length ?? 0);
  const [lines, setLines] = useState<Line[]>(
    () =>
      trip?.items.map((item, key) => ({
        key,
        category: item.category,
        name: item.name ?? "",
        amount: String(item.amountPaisa / 100),
        quantity: item.quantityMilli ? String(item.quantityMilli / 1000) : "",
      })) ?? [],
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const total = lines.reduce((sum, line) => sum + (parseTaka(line.amount) ?? 0), 0);
  const shopper = people.find((p) => p.id === shopperId);
  const earliest = `${money.month}-01`;

  useEffect(() => {
    if (id && !trip) setProblem(t("Someone already deleted that. Refresh this page."));
  }, [id, trip, t]);

  const add = (category: Category) => setLines((now) => [...now, { key: nextKey.current++, category, name: "", amount: "", quantity: "" }]);
  const change = (key: number, part: Partial<Line>) => setLines((now) => now.map((line) => (line.key === key ? { ...line, ...part } : line)));

  async function run(path: string, body: unknown) {
    setBusy(true);
    setProblem(null);
    try {
      await call(path, { method: "POST", body });
      router.back();
    } catch (e) {
      setProblem(problemText(e, t));
      setBusy(false);
    }
  }

  const save = () =>
    run("trips", {
      id: trip?.id ?? null,
      date,
      shopperId,
      paidFrom,
      items: lines.map(({ category, name, amount, quantity }) => ({ category, name, amount, quantity })),
    });

  const input = { borderWidth: 2, borderColor: c.control, borderRadius: radius.control, minHeight: 48, paddingHorizontal: 12, fontSize: 16, fontFamily: f.body, color: c.ink, backgroundColor: c.surface };

  return (
    <Screen edges={["bottom"]}>
      <Words bold size="big">
        {t("What did you buy?")}
      </Words>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {CATEGORY_KEYS.map((category) => (
          <Pressable
            key={category}
            accessibilityRole="button"
            disabled={lines.length >= MAX_LINES}
            onPress={() => add(category)}
            style={({ pressed }) => ({ backgroundColor: pressed ? c.peach : c.raised, borderRadius: radius.control, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44 })}
          >
            <Words bold size="small">
              {`+ ${t(CATEGORIES[category].label)}`}
            </Words>
          </Pressable>
        ))}
      </View>

      {lines.map(({ key, category, name, amount, quantity }) => {
        const { unit: unitName } = CATEGORIES[category];
        const label = t(CATEGORIES[category].label);
        const unit = unitName && t(unitName);
        return (
          <View key={key} style={{ backgroundColor: c.lemon, borderRadius: radius.control, padding: 10, gap: 8 }}>
            <Row>
              <TextInput
                accessibilityLabel={t("Which {item}, optional", { item: label.toLowerCase() })}
                placeholder={label}
                placeholderTextColor={c.ink}
                value={name}
                maxLength={MAX_NAME}
                onChangeText={(text) => change(key, { name: text })}
                style={[input, { flex: 1, borderColor: "transparent", backgroundColor: "transparent", fontFamily: f.bold }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("Remove {item}", { item: label.toLowerCase() })}
                onPress={() => setLines((now) => now.filter((line) => line.key !== key))}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <Words size="big" tone="muted">
                  ×
                </Words>
              </Pressable>
            </Row>
            <Row>
              <TextInput
                accessibilityLabel={t("Price of {item}, in taka", { item: label.toLowerCase() })}
                placeholder={`৳ ${t("Price")}`}
                placeholderTextColor={c.muted}
                keyboardType="decimal-pad"
                autoFocus={key === nextKey.current - 1 && !trip}
                value={amount}
                onChangeText={(text) => change(key, { amount: text })}
                style={[input, { flex: 1, minWidth: 0, width: 0 }]}
              />
              {unit && (
                <TextInput
                  accessibilityLabel={t("{unit} of {item}, optional", { unit, item: label.toLowerCase() })}
                  placeholder={`${t("Optional")} (${unit})`}
                  placeholderTextColor={c.muted}
                  keyboardType="decimal-pad"
                  value={quantity}
                  onChangeText={(text) => change(key, { quantity: text })}
                  style={[input, { flex: 1, minWidth: 0, width: 0 }]}
                />
              )}
            </Row>
          </View>
        );
      })}

      <View style={{ gap: 6 }}>
        <Words bold>{t("Date")}</Words>
        <Row style={{ backgroundColor: c.surface, borderRadius: radius.control, padding: 4, justifyContent: "space-between" }}>
          <Button small kind="quiet" label="‹" disabled={date <= earliest} onPress={() => setDate(addDays(date, -1))} />
          <Words bold>{t.date(date, { weekday: "short", day: "numeric", month: "short" })}</Words>
          <Button small kind="quiet" label="›" disabled={date >= latest} onPress={() => setDate(addDays(date, 1))} />
        </Row>
      </View>

      {isManager && (
        <View style={{ gap: 6 }}>
          <Words bold>{t("Who went?")}</Words>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {people.map((p) => (
              <Choice key={p.id} on={p.id === shopperId} label={p.isYou ? t("You") : p.name} onPress={() => setShopperId(p.id)} />
            ))}
          </View>
        </View>
      )}

      <View style={{ gap: 6 }}>
        <Words bold>{t("Who paid?")}</Words>
        <Row>
          <Choice on={paidFrom === "mess"} label={usesDeposits ? t("Mess fund") : t("Store, to pay later")} onPress={() => setPaidFrom("mess")} />
          <Choice on={paidFrom === "shopper"} label={shopper?.isYou ? t("I did") : (shopper?.name ?? "")} onPress={() => setPaidFrom("shopper")} />
        </Row>
        {paidFrom === "shopper" && (
          <Words size="small" tone="muted">
            {shopper?.isYou ? t("This comes off what you pay this month.") : t("This comes off what {name} pays this month.", { name: shopper?.name ?? "" })}
          </Words>
        )}
      </View>

      <Row style={{ justifyContent: "space-between" }}>
        <Words bold size="big">
          {t("Total")}
        </Words>
        <Words size="title">{t.taka(total)}</Words>
      </Row>
      <Problem>{problem}</Problem>
      <Button label={trip ? t("Save changes") : t("Save bazar")} busy={busy} disabled={lines.length === 0} onPress={save} />
      {trip && (
        <Button
          kind="danger"
          label={t("Delete")}
          onPress={() => confirm(t("Delete"), t.taka(trip.totalPaisa), t("Yes, delete it"), t("Cancel"), () => run("entries/delete", { kind: "trip", entryId: trip.id }))}
        />
      )}
    </Screen>
  );
}

function Choice({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{ flexGrow: 1, minHeight: 48, borderRadius: radius.control, borderWidth: 2, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.peach : c.surface, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" }}
    >
      <Words bold>{label}</Words>
    </Pressable>
  );
}
