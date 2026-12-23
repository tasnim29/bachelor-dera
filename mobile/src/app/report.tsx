import { useLocalSearchParams } from "expo-router";
import type { ReactNode } from "react";
import { ScrollView, Share, View } from "react-native";
import { moneyGoes, signed } from "@/features/money/balance-words";
import type { PersonHisab } from "@/features/money/hisab";
import { BILLS, CATEGORIES } from "@/features/money/kinds";
import { lastDayOf } from "@/lib/dates";
import type { T } from "@/lib/i18n";
import { Button, Card, Problem, Row, Screen, Words, useLoad } from "~/components/ui";
import { useLang } from "~/lib/lang";
import { useColors } from "~/lib/theme";
import type { Money } from "~/lib/types";

const result = ({ balancePaisa }: PersonHisab, t: T) =>
  balancePaisa === 0 ? t("Settled") : t(balancePaisa < 0 ? "Pays {amount}" : "Gets {amount}", { amount: t.taka(Math.abs(balancePaisa)) });

/** The whole month on one page, like the website's printable report. */
export default function Report() {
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
  const { money, hisab } = data;
  const { today, people } = money;
  const last = lastDayOf(money.month);
  const until = money.month === today.slice(0, 7) && today < last ? today : last;
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? "";
  const food = hisab.bazarPaisa - hisab.unsharedPaisa;
  const pays = hisab.people.filter((p) => p.balancePaisa < 0);
  const gets = hisab.people.filter((p) => p.balancePaisa > 0);
  const bazarPaid = hisab.bazarPaisa - hisab.unpaidBazarPaisa;
  const otherPaid = hisab.paidPaisa - bazarPaid;
  const title = t("Hisab for {date}", { date: t.date(`${money.month}-01`, { month: "long", year: "numeric" }) });
  const shareText = [title, ...hisab.people.map((p) => `${p.name}: ${result(p, t)}`)].join("\n");

  return (
    <Screen edges={["bottom"]}>
      <Words size="title">{title}</Words>
      <Words tone="muted">
        {until === last
          ? t("1 to {date}", { date: t.date(last, { day: "numeric", month: "long" }) })
          : t("So far, up to {date}. The numbers will change until the month ends.", { date: t.date(until, { day: "numeric", month: "long" }) })}
      </Words>

      <Part title={t("Meal rate")}>
        {hisab.ratePaisa === null ? (
          <Words>{t("No meals yet, so there is no meal rate.")}</Words>
        ) : (
          <>
            <Words>{t(hisab.meals === 1 ? "{amount} bazar ÷ {count} meal" : "{amount} bazar ÷ {count} meals", { amount: t.taka(hisab.bazarPaisa), count: hisab.meals })}</Words>
            <Words size="title">{t("{amount} a meal", { amount: t.taka(hisab.ratePaisa) })}</Words>
          </>
        )}
        {hisab.unsharedPaisa > 0 && <Words tone="muted">{t("{amount} of bazar isn't shared yet, because nobody has eaten.", { amount: t.taka(hisab.unsharedPaisa) })}</Words>}
      </Part>

      <Part title={t("Meals and bazar")}>
        <Table
          head={[t("Name"), t("Meals"), t("Meal cost"), t("Own bazar"), t("Left to pay")]}
          rows={[
            ...hisab.people.map((p) => [p.name, t.number(p.meals), t.taka(p.mealPaisa), signed(-p.bazarPaidPaisa, t), signed(p.mealDuePaisa, t)]),
            [t("Total"), t.number(hisab.meals), t.taka(food), signed(-bazarPaid, t), signed(food - bazarPaid, t)],
          ]}
        />
        <Words size="small" tone="muted">
          {t("Meal cost is meals times the meal rate. A minus under Left to pay means they spent more on bazar than they ate.")}
        </Words>
      </Part>

      {(money.usesBills || otherPaid > 0) && (
        <Part title={t("Everyone's hisab")}>
          <Table
            head={[t("Name"), ...(money.usesBills ? [t("Rent"), t("Bills")] : []), t("Meals"), ...(otherPaid > 0 ? [t("Already paid")] : []), t("Result")]}
            rows={[
              ...hisab.people.map((p) => [
                p.name,
                ...(money.usesBills ? [t.taka(p.rentPaisa), t.taka(p.billPaisa)] : []),
                signed(p.mealDuePaisa, t),
                ...(otherPaid > 0 ? [signed(p.bazarPaidPaisa - p.paidPaisa, t)] : []),
                result(p, t),
              ]),
              [t("Total"), ...(money.usesBills ? [t.taka(hisab.rentPaisa), t.taka(hisab.billPaisa)] : []), signed(food - bazarPaid, t), ...(otherPaid > 0 ? [signed(-otherPaid, t)] : []), ""],
            ]}
          />
          {otherPaid > 0 && (
            <Words size="small" tone="muted">
              {[money.usesBills ? t("Already paid is whole bills they paid for everyone.") : "", hisab.depositPaisa > 0 ? t("It includes their deposits.") : ""].filter(Boolean).join(" ")}
            </Words>
          )}
        </Part>
      )}

      <Part title={t("Needs to pay")}>
        <People people={pays} none={t("Nobody needs to pay.")} />
      </Part>
      <Part title={t("Gets money back")}>
        <People people={gets} none={t("Nobody gets money back.")} />
      </Part>

      {money.usesBills && (
        <Part title={t("Shared bills")}>
          {money.bills.length === 0 ? (
            <Words>{t("No shared bills this month.")}</Words>
          ) : (
            <Table
              head={[t("Bill"), t("Amount"), t("Paid by"), t("Shared by"), t("Each share")]}
              rows={money.bills.map((bill) => {
                const shares = bill.shares.map((s) => s.amountPaisa);
                const least = Math.min(...shares);
                return [
                  bill.name ?? t(BILLS[bill.kind]),
                  t.taka(bill.amountPaisa),
                  bill.paidBy ? name(bill.paidBy) : t("Nobody yet"),
                  bill.shares.length === people.length ? `${t("Everyone")} (${t.number(people.length)})` : bill.shares.map((s) => name(s.membershipId)).join(", "),
                  shares.some((s) => s !== least) ? t("about {amount}", { amount: t.taka(least) }) : t.taka(least),
                ];
              })}
            />
          )}
        </Part>
      )}

      <Part title={t("Bazar")}>
        {money.byCategory.length === 0 ? (
          <Words>{t("No bazar this month.")}</Words>
        ) : (
          <Table head={[t("Category"), t("Spent")]} rows={money.byCategory.map(({ category, amountPaisa }) => [t(CATEGORIES[category].label), t.taka(amountPaisa)])} />
        )}
      </Part>

      <Part title={t("Where the money goes")}>
        <Table
          head={[t("For"), t("Amount")]}
          rows={[...moneyGoes(hisab, t).map(({ title: what, paisa }) => [what, signed(paisa, t)]), [t("Everyone pays together"), t.taka(hisab.toCollectPaisa)]]}
        />
      </Part>

      <Button label={t("Share")} onPress={() => Share.share({ message: shareText }).catch(() => {})} />
    </Screen>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <Words size="big" display>
        {title}
      </Words>
      {children}
    </Card>
  );
}

/** A small table that scrolls sideways when it is wider than the phone. The last row is the total. */
function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  const c = useColors();
  const width = (i: number) => (i === 0 ? 120 : 96);
  return (
    <ScrollView horizontal>
      <View>
        <Row style={{ gap: 0, borderBottomWidth: 2, borderBottomColor: c.ink, paddingBottom: 4 }}>
          {head.map((title, i) => (
            <Words key={title} size="small" bold style={{ width: width(i), textAlign: i ? "right" : "left", paddingRight: 8 }}>
              {title}
            </Words>
          ))}
        </Row>
        {rows.map((row, r) => (
          <Row key={r} style={{ gap: 0, borderBottomWidth: 1, borderBottomColor: c.line, paddingVertical: 6 }}>
            {row.map((value, i) => (
              <Words key={i} size="small" bold={i === 0 || i === row.length - 1} style={{ width: width(i), textAlign: i ? "right" : "left", paddingRight: 8 }}>
                {value}
              </Words>
            ))}
          </Row>
        ))}
      </View>
    </ScrollView>
  );
}

function People({ people, none }: { people: PersonHisab[]; none: string }) {
  const { t } = useLang();
  if (!people.length) return <Words>{none}</Words>;
  return (
    <>
      {people.map((p) => (
        <Row key={p.id} style={{ justifyContent: "space-between" }}>
          <Words bold>{p.name}</Words>
          <Words size="big" display>
            {t.taka(Math.abs(p.balancePaisa))}
          </Words>
        </Row>
      ))}
    </>
  );
}
