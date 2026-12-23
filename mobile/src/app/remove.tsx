import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { earliestLastDay } from "@/features/mess/last-day";
import { DatePick, FormFooter, useSaving } from "~/components/form";
import { Screen, Words } from "~/components/ui";
import { today as dhakaToday } from "~/lib/ask";
import { useLang } from "~/lib/lang";

/** For the manager: takes someone out of the mess from a chosen last day. */
export default function RemoveMember() {
  const { t } = useLang();
  const { membershipId, name, joinedOn } = useLocalSearchParams<{ membershipId: string; name: string; joinedOn: string }>();
  const today = dhakaToday();
  const earliest = [earliestLastDay(today), joinedOn].sort().at(-1)!;
  const [lastDay, setLastDay] = useState(today);
  const saving = useSaving();
  return (
    <Screen edges={["bottom"]}>
      <Words size="title">{t("Remove {name} from the mess?", { name })}</Words>
      {[
        t("Their meals stop after the last day."),
        t("What they owe or get back stays in that month's hisab, with their full share of its rent and bills."),
        t("Their later bazar days become empty. Make the schedule again to fill them."),
        t("They can't open this mess any more."),
      ].map((line) => (
        <Words key={line}>{`• ${line}`}</Words>
      ))}
      <DatePick label={t("Last day here")} value={lastDay} onChange={setLastDay} min={earliest} max={today} />
      <FormFooter saving={saving} submit={t("Remove")} onSave={() => saving.run("members/remove", { membershipId, lastDay })} />
    </Screen>
  );
}
