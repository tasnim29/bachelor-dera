import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { lastDayOf } from "@/lib/dates";
import { Choice, Choices, DatePick, FormFooter, useSaving, who } from "~/components/form";
import { Field, Problem, Screen, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import type { Money } from "~/lib/types";

/** Adds money someone put into the mess fund, or changes it when opened with its id. */
export default function DepositScreen() {
  const { month, id } = useLocalSearchParams<{ month: string; id?: string }>();
  const { data, error } = useLoad<Money>(`money?month=${month}`);
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  return <DepositForm money={data.money} id={id ?? null} />;
}

function DepositForm({ money, id }: { money: Money["money"]; id: string | null }) {
  const { t } = useLang();
  const deposit = id ? money.deposits.find((d) => d.id === id) : undefined;
  const latest = money.month === money.today.slice(0, 7) ? money.today : lastDayOf(money.month);
  const [person, setPerson] = useState(deposit?.membershipId ?? money.people.find((p) => p.isYou)?.id ?? "");
  const [amount, setAmount] = useState(deposit ? String(deposit.amountPaisa / 100) : "");
  const [date, setDate] = useState(deposit?.date ?? latest);
  const saving = useSaving();
  return (
    <Screen edges={["bottom"]}>
      <Words size="title">{deposit ? t("Edit deposit") : t("Who gave money?")}</Words>
      <Words bold>{t("Person")}</Words>
      <Choices>
        {money.people.map((p) => (
          <Choice key={p.id} on={p.id === person} label={who(p, t)} onPress={() => setPerson(p.id)} />
        ))}
      </Choices>
      <Field label={t("Amount in taka")} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <DatePick label={t("Date")} value={date} onChange={setDate} min={`${money.month}-01`} max={latest} />
      <FormFooter
        saving={saving}
        submit={deposit ? t("Save changes") : t("Save deposit")}
        onSave={() => saving.run("deposits", { id: deposit?.id ?? null, date, membershipId: person, amount })}
        entry={deposit && { kind: "deposit", id: deposit.id, what: t("Edit deposit of {amount}", { amount: t.taka(deposit.amountPaisa) }) }}
      />
    </Screen>
  );
}
