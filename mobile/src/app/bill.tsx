import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { splitBill } from "@/features/money/hisab";
import { BILL_KEYS, BILLS, MAX_NAME, type BillKind } from "@/features/money/kinds";
import { lastDayOf } from "@/lib/dates";
import { parseTaka } from "@/lib/money";
import { Choice, Choices, DatePick, FormFooter, PeoplePicker, useSaving, who } from "~/components/form";
import { Card, Field, Problem, Screen, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useColors } from "~/lib/theme";
import type { Money } from "~/lib/types";

/** Adds a shared bill such as electricity, or changes one when opened with its id. */
export default function BillScreen() {
  const { month, id } = useLocalSearchParams<{ month: string; id?: string }>();
  const { data, error } = useLoad<Money>(`money?month=${month}`);
  if (!data) {
    return (
      <Screen edges={["bottom"]}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  return <BillForm money={data.money} id={id ?? null} />;
}

function BillForm({ money, id }: { money: Money["money"]; id: string | null }) {
  const { t } = useLang();
  const c = useColors();
  const { people, fixedBills } = money;
  const bill = id ? money.bills.find((b) => b.id === id) : undefined;
  const latest = money.month === money.today.slice(0, 7) ? money.today : lastDayOf(money.month);
  const [kind, setKind] = useState<BillKind>(bill?.kind ?? "electricity");
  const [name, setName] = useState(bill?.name ?? "");
  const [amount, setAmount] = useState(bill ? String(bill.amountPaisa / 100) : "");
  const [date, setDate] = useState(bill?.date ?? latest);
  const [paidBy, setPaidBy] = useState(bill ? (bill.paidBy ?? "") : (people.find((p) => p.isYou)?.id ?? ""));
  const [payers, setPayers] = useState(() => bill?.shares.map((s) => s.membershipId) ?? people.map((p) => p.id));
  const saving = useSaving();
  const paisa = parseTaka(amount);
  const shares = splitBill(paisa ?? 0, payers.length || 1);
  const share = t.taka(shares[0]);
  const same = shares.every((s) => s === shares[0]);
  const fixed = bill?.fixed ? bill : !bill && kind !== "other" ? fixedBills.find((b) => b.kind === kind) : undefined;
  // Rent has its own form. Bills saved as rent before that can still be changed.
  const kinds = BILL_KEYS.filter((key) => key !== "rent" || bill?.kind === "rent");

  return (
    <Screen edges={["bottom"]}>
      <Words size="title">{bill ? t("Edit bill") : t("Add a shared bill")}</Words>
      {fixed && (
        <Card tint={c.lemon}>
          <Words>{t("{bill} is fixed at {amount} a month. What you save here counts instead, for this month only.", { bill: fixed.name ?? t(BILLS[fixed.kind]), amount: t.taka(fixed.amountPaisa) })}</Words>
        </Card>
      )}
      <Words bold>{t("What is it for?")}</Words>
      <Choices>
        {kinds.map((key) => (
          <Choice key={key} on={kind === key} label={t(BILLS[key])} onPress={() => setKind(key)} />
        ))}
      </Choices>
      {kind === "other" && <Field label={t("Name")} value={name} onChangeText={setName} maxLength={MAX_NAME} />}
      <Field label={t("Amount in taka")} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
      <DatePick label={t("Date")} value={date} onChange={setDate} min={`${money.month}-01`} max={latest} />
      <Words bold>{t("Who paid it?")}</Words>
      <Choices>
        {people.map((p) => (
          <Choice key={p.id} on={paidBy === p.id} label={who(p, t)} onPress={() => setPaidBy(p.id)} />
        ))}
        <Choice on={paidBy === ""} label={t("No member yet")} onPress={() => setPaidBy("")} />
      </Choices>
      <Words bold>{t("Who shares it?")}</Words>
      <PeoplePicker people={people} chosen={payers} onChange={setPayers} />
      <Words tone="muted">
        {paisa && payers.length
          ? t(payers.length === 1 ? "{count} person pays {amount}." : "{count} people pay {amount} each.", { count: payers.length, amount: same ? share : t("about {amount}", { amount: share }) })
          : t("The bill is split equally.")}
      </Words>
      <FormFooter
        saving={saving}
        submit={bill ? t("Save changes") : t("Save bill")}
        // A fixed bill has no entry yet, so saving it adds one for this month.
        onSave={() => saving.run("bills", { id: bill && !bill.fixed ? bill.id : null, date, name, kind, amount, paidBy, memberIds: payers })}
        entry={bill && !bill.fixed ? { kind: "bill", id: bill.id, what: t("Edit {bill} bill", { bill: bill.name ?? t(BILLS[bill.kind]) }) } : undefined}
      />
    </Screen>
  );
}
