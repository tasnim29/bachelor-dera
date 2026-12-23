import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { BILLS, MAX_NAME } from "@/features/money/kinds";
import { FormFooter, useSaving } from "~/components/form";
import { Button, Field, Problem, Row, Screen, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { radius, useColors, useFonts } from "~/lib/theme";
import type { Money } from "~/lib/types";

const USUAL = ["gas", "wifi", "cook", "electricity"] as const;

/** For the manager: bills that are the same every month, written once. */
export default function FixedBillsScreen() {
  const { month } = useLocalSearchParams<{ month: string }>();
  const { data, error } = useLoad<Money>(`money?month=${month}`);
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  return <FixedForm money={data.money} />;
}

function FixedForm({ money }: { money: Money["money"] }) {
  const { t } = useLang();
  const c = useColors();
  const f = useFonts();
  const { fixedBills } = money;
  const others = fixedBills.filter((bill) => bill.kind === "other");
  const [usual, setUsual] = useState<Record<string, string>>(() =>
    Object.fromEntries(USUAL.map((kind) => {
      const bill = fixedBills.find((b) => b.kind === kind);
      return [kind, bill ? String(bill.amountPaisa / 100) : ""];
    })),
  );
  const [rows, setRows] = useState(() => [...others.map((b) => ({ name: b.name ?? "", amount: String(b.amountPaisa / 100) })), { name: "", amount: "" }]);
  const saving = useSaving();
  const input = { borderWidth: 2, borderColor: c.control, borderRadius: radius.control, minHeight: 48, paddingHorizontal: 12, fontSize: 16, fontFamily: f.body, color: c.ink, backgroundColor: c.surface };
  const setRow = (i: number, part: Partial<(typeof rows)[number]>) => setRows((now) => now.map((row, j) => (j === i ? { ...row, ...part } : row)));

  return (
    <Screen edges={["bottom"]}>
      <Words size="title">{t("Bills that are the same every month")}</Words>
      <Words tone="muted">
        {t("Write them once. They count every month from {month} on, split equally, until you change them. Leave a bill empty if it changes each month.", { month: t.date(`${money.month}-01`, { month: "long" }) })}
      </Words>
      {USUAL.map((kind) => (
        <Field key={kind} label={t(BILLS[kind])} placeholder={t("Not fixed")} value={usual[kind]} onChangeText={(text) => setUsual((now) => ({ ...now, [kind]: text }))} keyboardType="decimal-pad" />
      ))}
      <Words bold>{t("Other")}</Words>
      {rows.map((row, i) => (
        <Row key={i}>
          <TextInput
            accessibilityLabel={t("Name of bill {number}", { number: i + 1 })}
            placeholder={t("Such as rubbish")}
            placeholderTextColor={c.muted}
            value={row.name}
            maxLength={MAX_NAME}
            onChangeText={(text) => setRow(i, { name: text })}
            style={[input, { flex: 2, minWidth: 0, width: 0 }]}
          />
          <TextInput
            accessibilityLabel={t("Amount of bill {number}, in taka", { number: i + 1 })}
            placeholder={t("Taka")}
            placeholderTextColor={c.muted}
            value={row.amount}
            keyboardType="decimal-pad"
            onChangeText={(text) => setRow(i, { amount: text })}
            style={[input, { flex: 1, minWidth: 0, width: 0 }]}
          />
        </Row>
      ))}
      {rows.length < 10 && (
        <View style={{ alignItems: "flex-start" }}>
          <Button small kind="quiet" label={t("Add another")} onPress={() => setRows((now) => [...now, { name: "", amount: "" }])} />
        </View>
      )}
      <FormFooter
        saving={saving}
        submit={t("Save fixed bills")}
        onSave={() =>
          saving.run("fixed-bills", {
            month: money.month,
            bills: [...USUAL.map((kind) => ({ kind, name: "", amount: usual[kind] })), ...rows.map((row) => ({ kind: "other", name: row.name, amount: row.amount }))],
          })
        }
      />
    </Screen>
  );
}
