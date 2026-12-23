import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { balanceText, signed } from "@/features/money/balance-words";
import { BILLS } from "@/features/money/kinds";
import { describeRateChange, signedTaka } from "@/features/money/rate-change-words";
import { MonthSwitch } from "~/components/month-switch";
import { Avatar, Button, Card, Hero, Problem, Row, Screen, Words, problemText, useLoad } from "~/components/ui";
import { useSession } from "~/lib/session";
import { useLang } from "~/lib/lang";
import { useColors } from "~/lib/theme";
import type { Money } from "~/lib/types";

export default function HisabScreen() {
  const { t } = useLang();
  const c = useColors();
  const [month, setMonth] = useState<string | null>(null);
  const { data, error, loading, reload } = useLoad<Money>(month ? `money?month=${month}` : "money");
  if (!data) {
    return (
      <Screen refreshing={loading} onRefresh={reload}>
        <Problem>{error}</Problem>
      </Screen>
    );
  }
  const { money, hisab, rateChange } = data;
  const { you } = hisab;
  const thisMonth = money.today.slice(0, 7);
  const soFar = money.month === thisMonth;
  const monthName = t.date(`${money.month}-01`, { month: "long" });
  const mine = balanceText(you, t);
  const short = (date: string) => t.date(date, { day: "numeric", month: "short" });
  // Whoever pays the most comes first.
  const people = [...hisab.people].sort((a, b) => a.balancePaisa - b.balancePaisa);
  const go = (pathname: "/rent" | "/bill" | "/deposit" | "/fixed-bills", id?: string) => router.push({ pathname, params: { month: money.month, ...(id ? { id } : {}) } });

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Problem>{error}</Problem>
      <Hero>
        <Words size="big" display tone="onHero">
          {t(soFar ? "{balance} in {month} so far" : "{balance} in {month}", { balance: mine.words, month: monthName })}
        </Words>
        <Words size="huge" tone="onHero">
          {mine.amount ?? t.taka(0)}
        </Words>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 24, rowGap: 8 }}>
          {[
            ...(money.usesBills
              ? [
                  [t("Rent"), t.taka(you.rentPaisa)],
                  [t("Bills"), t.taka(you.billPaisa)],
                ]
              : []),
            [t(you.meals === 1 ? "Your {count} meal" : "Your {count} meals", { count: you.meals }), t.taka(you.mealPaisa)],
            [t("Already paid"), signed(-you.paidPaisa, t)],
            [t("Meal rate"), t.taka(hisab.ratePaisa ?? 0)],
          ].map(([name, amount]) => (
            <View key={name}>
              <Words bold tone="onHero">
                {name}
              </Words>
              <Words size="big" display tone="onHero">
                {amount}
              </Words>
            </View>
          ))}
        </View>
        <Row>
          <View style={{ flex: 1 }}>
            <Button kind="quiet" label={t("Month report")} onPress={() => router.push({ pathname: "/report", params: { month: money.month } })} />
          </View>
          <View style={{ flex: 1 }}>
            <Button kind="quiet" label={t("Mess Wrapped")} onPress={() => router.push({ pathname: "/wrapped", params: { month: money.month } })} />
          </View>
        </Row>
      </Hero>

      <MonthSwitch month={money.month} firstMonth={money.firstMonth} thisMonth={thisMonth} onChange={setMonth} />

      <Card>
        <Words size="title">{t("Who pays what, {date}", { date: t.date(`${money.month}-01`, { month: "long", year: "numeric" }) })}</Words>
        {hisab.meals > 0 ? (
          <Words tone="muted">
            {`${t("Meal rate {amount}", { amount: t.taka(hisab.ratePaisa ?? 0) })}. ${t(hisab.meals === 1 ? "{amount} bazar shared by {count} meal." : "{amount} bazar shared by {count} meals.", { amount: t.taka(hisab.bazarPaisa), count: hisab.meals })}`}
          </Words>
        ) : (
          <Words tone="muted">{t("Nobody has eaten in {month}, so the bazar can't be shared yet.", { month: monthName })}</Words>
        )}
        {people.map((person) => {
          const { words, amount } = balanceText(person, t);
          const pays = person.balancePaisa < 0;
          return (
            <View key={person.id} style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10, gap: 4 }}>
              <Row>
                <Avatar name={person.name} image={person.image} size={40} />
                <View style={{ flex: 1 }}>
                  <Words bold>{person.isYou ? t("You") : person.name}</Words>
                  <Words size="small" tone="muted">
                    {`${t(person.meals === 1 ? "{count} meal" : "{count} meals", { count: person.meals })} · ${t.taka(person.costPaisa)}`}
                  </Words>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Words size="small" bold tone={pays ? "danger" : "leaf"}>
                    {words}
                  </Words>
                  {amount && (
                    <Words size="big" display tone={pays ? "danger" : "leaf"}>
                      {amount}
                    </Words>
                  )}
                </View>
              </Row>
            </View>
          );
        })}
      </Card>

      {rateChange && <RateChangeCard change={rateChange.change} month={money.month} previous={rateChange.previous} soFar={soFar} />}

      {money.usesBills && (
        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Words size="title">{t("Rent")}</Words>
              <Words tone="muted">{t("{amount} in total", { amount: t.taka(hisab.rentPaisa) })}</Words>
            </View>
            <Button small label={money.rents.length ? t("Change rent") : t("Set rent")} onPress={() => go("/rent")} />
          </Row>
          <Words size="small" tone="muted">
            {t("Write each person's rent once. It is added to what they pay every month, next to food and bills.")}
          </Words>
          {hisab.people.map((person) => (
            <Row key={person.id} style={{ justifyContent: "space-between" }}>
              <Words style={{ flex: 1 }}>{person.isYou ? t("You") : person.name}</Words>
              <Words bold>{person.rentPaisa ? t.taka(person.rentPaisa) : t("Not set")}</Words>
            </Row>
          ))}
        </Card>
      )}

      {money.usesBills && (
        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Words size="title">{t("Shared bills")}</Words>
              <Words tone="muted">{t("{amount} in total", { amount: t.taka(hisab.billPaisa) })}</Words>
            </View>
            <Button small label={t("Add bill")} onPress={() => go("/bill")} />
          </Row>
          <Words size="small" tone="muted">
            {t("Electricity, Wi-Fi and so on. Everyone pays their share, and whoever paid the bill gets all of it taken off what they pay.")}
          </Words>
          {money.bills.length === 0 && <Words bold>{t("No bills yet this month.")}</Words>}
          {money.bills.map((bill) => {
            const share = bill.shares.find((s) => s.membershipId === money.myId);
            const payer = money.people.find((p) => p.id === bill.paidBy);
            return (
              <View key={bill.id} style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8, gap: 2 }}>
                <Row style={{ justifyContent: "space-between" }}>
                  <Words bold style={{ flex: 1 }}>
                    {`${bill.name ?? t(BILLS[bill.kind])}, ${bill.fixed ? t("fixed every month") : short(bill.date)}`}
                  </Words>
                  <Words size="big" display>
                    {t.taka(bill.amountPaisa)}
                  </Words>
                </Row>
                <Words size="small" tone="muted">
                  {`${share ? t("Your share {amount}", { amount: t.taka(share.amountPaisa) }) : t("Not shared with you")}, ${t("split by {count}", { count: bill.shares.length })}`}
                </Words>
                <Words size="small" tone="muted">
                  {`${payer ? (payer.isYou ? t("You paid it") : t("{name} paid it", { name: payer.name })) : t("No member has paid it yet")}${bill.addedBy && bill.addedBy !== payer?.name ? `, ${t("added by {name}", { name: bill.addedBy })}` : ""}`}
                </Words>
                {bill.canEdit && (
                  <View style={{ alignItems: "flex-start" }}>
                    <Button small kind="quiet" label={t("Edit")} onPress={() => go("/bill", bill.id)} />
                  </View>
                )}
              </View>
            );
          })}
          {money.isManager && <Button small kind="quiet" label={t("Fixed bills")} onPress={() => go("/fixed-bills")} />}
        </Card>
      )}

      {(money.usesDeposits || money.deposits.length > 0) && (
        <Card>
          <Row style={{ justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Words size="title">{t("Deposits")}</Words>
              <Words tone="muted">{t("{amount} in total", { amount: t.taka(hisab.depositPaisa) })}</Words>
            </View>
            <Button small label={t("Add deposit")} onPress={() => go("/deposit")} />
          </Row>
          <Words size="small" tone="muted">
            {t("Money each person puts into the mess fund before it is spent.")}
          </Words>
          {[...hisab.people]
            .sort((a, b) => b.depositPaisa - a.depositPaisa)
            .map((person) => (
              <Row key={person.id} style={{ justifyContent: "space-between" }}>
                <Words style={{ flex: 1 }}>{person.isYou ? t("You") : person.name}</Words>
                <Words bold>{t.taka(person.depositPaisa)}</Words>
              </Row>
            ))}
          {money.deposits.length > 0 && <Words bold size="big">{t("Every deposit")}</Words>}
          {money.deposits.map((deposit) => {
            const giver = money.people.find((p) => p.id === deposit.membershipId);
            return (
              <Row key={deposit.id} style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 6 }}>
                <View style={{ flex: 1 }}>
                  <Words bold>{giver?.isYou ? t("You") : (giver?.name ?? "")}</Words>
                  <Words size="small" tone="muted">
                    {`${short(deposit.date)}${deposit.addedBy !== giver?.name ? `, ${t("added by {name}", { name: deposit.addedBy ?? "" })}` : ""}`}
                  </Words>
                </View>
                <Words bold>{t.taka(deposit.amountPaisa)}</Words>
                {deposit.canEdit && <Button small kind="quiet" label={t("Edit")} onPress={() => go("/deposit", deposit.id)} />}
              </Row>
            );
          })}
        </Card>
      )}

      {money.isManager && <Settings usesBills={money.usesBills} usesDeposits={money.usesDeposits} onSaved={reload} />}
    </Screen>
  );
}

/** The same explanation as the website, from the same shared words. */
function RateChangeCard(props: { change: NonNullable<Money["rateChange"]>["change"]; month: string; previous: string; soFar: boolean }) {
  const { t } = useLang();
  const c = useColors();
  const { change } = props;
  const { title, summary, rows, note } = describeRateChange(change, props.month, props.previous, props.soFar, t);
  return (
    <Card>
      <Words size="title">{title}</Words>
      <Words tone="muted">{summary}</Words>
      {change.changePaisa !== 0 && (
        <Words size="huge" tone={change.changePaisa > 0 ? "danger" : "leaf"}>
          {signedTaka(change.changePaisa, t)}
        </Words>
      )}
      {rows.length > 0 && <Words bold>{t("What each part added to every meal:")}</Words>}
      {rows.map((row) => (
        <View key={row.key} style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8, gap: 2 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <Words bold style={{ flex: 1 }}>
              {row.name}
            </Words>
            <Words size="big" display tone={row.effect > 0 ? "danger" : "leaf"}>
              {signedTaka(row.effect, t)}
            </Words>
          </Row>
          {row.lines.map((line) => (
            <Words key={line} size="small" tone="muted">
              {line}
            </Words>
          ))}
        </View>
      ))}
      <Words size="small" tone="muted">
        {note}
      </Words>
    </Card>
  );
}

const choices = [
  { key: "usesBills", title: "Rent and bills", text: "Add rent, electricity, gas and Wi-Fi to what everyone pays. They never change the meal rate." },
  { key: "usesDeposits", title: "Deposits", text: "For a mess that takes money from everyone first and spends from that." },
] as const;

/** For the manager: what the hisab covers besides meals. */
function Settings({ onSaved, ...settings }: { usesBills: boolean; usesDeposits: boolean; onSaved: () => void }) {
  const { t } = useLang();
  const { call } = useSession();
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <Card>
      <Words size="title">{t("Also keep track of")}</Words>
      {choices.map(({ key, title, text }) => (
        <Row key={key}>
          <View style={{ flex: 1 }}>
            <Words bold>{t(title)}</Words>
            <Words size="small" tone="muted">
              {t(text)}
            </Words>
          </View>
          <Button
            small
            kind="quiet"
            label={settings[key] ? t("Turn off") : t("Turn on")}
            onPress={async () => {
              setProblem(null);
              try {
                await call("money-settings", { method: "POST", body: { [key]: !settings[key] } });
                onSaved();
              } catch (e) {
                setProblem(problemText(e, t));
              }
            }}
          />
        </Row>
      ))}
      <Problem>{problem}</Problem>
    </Card>
  );
}
