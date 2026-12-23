// What each reminder says, and when it goes out. Pure, and shared by the server and the mobile app.
import { addDays } from "@/lib/dates";
import { translator, type Lang } from "@/lib/i18n";

export type Kind = "bazar-today" | "lunch" | "dinner" | "bazar-tomorrow";
export type Message = { title: string; body: string; url: string; tag: string };

/** The hour each reminder goes out, in Bangladesh time. */
export const HOURS: Record<Kind, number> = { "bazar-today": 8, lunch: 10, dinner: 19, "bazar-tomorrow": 19 };

export function messageFor(kind: Kind, today: string, lang: Lang): Message {
  const t = translator(lang);
  switch (kind) {
    case "lunch":
      return {
        title: t("Eating lunch today?"),
        body: t("You're counted for lunch. Tap to cancel it if you won't eat."),
        url: "/meals",
        tag: kind,
      };
    case "dinner":
      return {
        title: t("Eating dinner tonight?"),
        body: t("You're counted for dinner. Tap to cancel it if you won't eat."),
        url: "/meals",
        tag: kind,
      };
    case "bazar-today":
      return {
        title: t("It's your bazar day today"),
        body: t("Tap to write down what you buy."),
        url: "/bazar",
        tag: "bazar",
      };
    case "bazar-tomorrow":
      return {
        title: t("Tomorrow is your bazar day"),
        body: t("{day}. Tap to see the schedule.", {
          day: t.date(addDays(today, 1), { weekday: "long", day: "numeric", month: "long" }),
        }),
        url: "/bazar",
        tag: "bazar",
      };
  }
}
