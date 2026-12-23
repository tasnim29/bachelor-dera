// Form pieces shared by the screens that add or change money, meals and the schedule.
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { Person } from "@/features/money/service";
import { addDays } from "@/lib/dates";
import { Avatar, Button, Problem, Row, Words, problemText } from "~/components/ui";
import { confirm } from "~/lib/ask";
import { useLang } from "~/lib/lang";
import { useSession } from "~/lib/session";
import { radius, useColors } from "~/lib/theme";

/** A day, moved one at a time between `min` and `max`. */
export function DatePick({ label, value, onChange, min, max }: { label: string; value: string; onChange: (date: string) => void; min: string; max: string }) {
  const { t } = useLang();
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Words bold>{label}</Words>
      <Row style={{ backgroundColor: c.surface, borderRadius: radius.control, borderWidth: 2, borderColor: c.control, padding: 4, justifyContent: "space-between" }}>
        <Step label={t("One day earlier")} sign="‹" disabled={value <= min} onPress={() => onChange(addDays(value, -1))} />
        <Words bold>{t.date(value, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</Words>
        <Step label={t("One day later")} sign="›" disabled={value >= max} onPress={() => onChange(addDays(value, 1))} />
      </Row>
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
      style={{ width: 44, height: 44, borderRadius: radius.control, backgroundColor: c.raised, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.4 : 1 }}
    >
      <Words size="big" display>
        {sign}
      </Words>
    </Pressable>
  );
}

/** One of a few answers, like a radio button. */
export function Choice({ on, label, onPress, children }: { on: boolean; label: string; onPress: () => void; children?: ReactNode }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={{ flexGrow: 1, flexBasis: "28%", minHeight: 48, borderRadius: radius.control, borderWidth: 2, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.peach : c.surface, paddingHorizontal: 10, paddingVertical: 8, alignItems: "center", justifyContent: "center" }}
    >
      {children ?? (
        <Words bold style={{ textAlign: "center" }}>
          {label}
        </Words>
      )}
    </Pressable>
  );
}

export function Choices({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>;
}

/** Several people, each turned on or off. */
export function PeoplePicker({ people, chosen, onChange }: { people: Person[]; chosen: string[]; onChange: (ids: string[]) => void }) {
  const { t } = useLang();
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      {people.map((p) => {
        const on = chosen.includes(p.id);
        return (
          <Pressable
            key={p.id}
            accessibilityRole="checkbox"
            accessibilityLabel={p.isYou ? t("You") : p.name}
            accessibilityState={{ checked: on }}
            onPress={() => onChange(on ? chosen.filter((id) => id !== p.id) : people.filter((x) => x.id === p.id || chosen.includes(x.id)).map((x) => x.id))}
            style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 10, borderRadius: radius.control, borderWidth: 2, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.peach : c.surface }}
          >
            <Avatar name={p.name} image={p.image} size={34} />
            <Words bold style={{ flex: 1 }}>
              {p.isYou ? t("You") : p.name}
            </Words>
            <Words size="big" display tone={on ? "accent" : "muted"}>
              {on ? "✓" : ""}
            </Words>
          </Pressable>
        );
      })}
    </View>
  );
}

type Saving = { busy: boolean; problem: string | null; run: (path: string, body: unknown) => Promise<void> };

/** Sends a form, then goes back. Shows what went wrong instead, in the person's language. */
export function useSaving(): Saving {
  const { t } = useLang();
  const { call } = useSession();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return {
    busy,
    problem,
    run: async (path, body) => {
      setBusy(true);
      setProblem(null);
      try {
        await call(path, { method: "POST", body });
        router.back();
      } catch (e) {
        setProblem(problemText(e, t));
        setBusy(false);
      }
    },
  };
}

/** The save button, and a delete button for an entry that already exists. */
export function FormFooter({ saving, submit, onSave, entry, children }: { saving: Saving; submit: string; onSave: () => void; entry?: { kind: "trip" | "deposit" | "bill"; id: string; what: string }; children?: ReactNode }) {
  const { t } = useLang();
  return (
    <View style={{ gap: 12, marginTop: 4 }}>
      {children}
      <Problem>{saving.problem}</Problem>
      <Button label={saving.busy ? t("Saving…") : submit} busy={saving.busy} onPress={onSave} />
      {entry && (
        <Button
          kind="danger"
          label={t("Delete")}
          onPress={() => confirm(t("Delete"), entry.what, t("Yes, delete it"), t("Cancel"), () => saving.run("entries/delete", { kind: entry.kind, entryId: entry.id }))}
        />
      )}
    </View>
  );
}

export const who = (person: Person | undefined, t: ReturnType<typeof useLang>["t"]) => (person?.isYou ? t("You") : (person?.name ?? ""));
