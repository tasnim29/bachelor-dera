import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FormFooter, useSaving, who } from "~/components/form";
import { Field, Problem, Screen, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import type { Money } from "~/lib/types";

/** The manager sets everyone's rent. Members set their own. */
export default function RentScreen() {
  const { t } = useLang();
  const { month } = useLocalSearchParams<{ month: string }>();
  const { data, error } = useLoad<Money>(`money?month=${month}`);
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  const { money } = data;
  return <RentForm money={money} title={money.isManager ? t("Set everyone's rent") : t("Set your rent")} />;
}

function RentForm({ money, title }: { money: Money["money"]; title: string }) {
  const { t } = useLang();
  const shown = money.isManager ? money.people : money.people.filter((p) => p.isYou);
  const [amounts, setAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(shown.map((p) => {
      const rent = money.rents.find((r) => r.membershipId === p.id);
      return [p.id, rent ? String(rent.amountPaisa / 100) : ""];
    })),
  );
  const saving = useSaving();
  return (
    <Screen edges={["bottom"]}>
      <Words size="title">{title}</Words>
      <Words tone="muted">{t("Rent for one month, in taka. It stays the same from {month} on, until someone changes it.", { month: t.date(`${money.month}-01`, { month: "long" }) })}</Words>
      {shown.map((p) => (
        <Field
          key={p.id}
          label={money.isManager ? who(p, t) : t("Your rent")}
          placeholder={t("No rent")}
          value={amounts[p.id]}
          onChangeText={(text) => setAmounts((now) => ({ ...now, [p.id]: text }))}
          keyboardType="decimal-pad"
        />
      ))}
      <FormFooter saving={saving} submit={t("Save rent")} onSave={() => saving.run("rents", { month: money.month, rents: shown.map((p) => ({ membershipId: p.id, amount: amounts[p.id] })) })} />
    </Screen>
  );
}
