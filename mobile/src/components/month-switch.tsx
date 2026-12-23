import { addMonths } from "@/lib/dates";
import { Button, Row } from "~/components/ui";
import { useLang } from "~/lib/lang";

/** Moves between months, back to the mess's first one. */
export function MonthSwitch({ month, firstMonth, thisMonth, onChange }: { month: string; firstMonth: string; thisMonth: string; onChange: (month: string) => void }) {
  const { t } = useLang();
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <Button small kind="quiet" label={`‹ ${t("Previous month")}`} disabled={month <= firstMonth} onPress={() => onChange(addMonths(month, -1))} />
      <Button small kind="quiet" label={`${t("Next month")} ›`} disabled={month >= thisMonth} onPress={() => onChange(addMonths(month, 1))} />
    </Row>
  );
}
