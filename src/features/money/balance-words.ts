// What someone pays or gets back, in words. Pure, and shared by the website and the mobile app.
import type { T } from "@/lib/i18n";
import type { Hisab, PersonHisab } from "./hisab";

/** "You need to pay ৳120", "Gets back ৳50" or "Settled", in parts. */
export function balanceText({ balancePaisa, isYou }: PersonHisab, t: T) {
  if (balancePaisa === 0) return { words: t(isYou ? "You're settled" : "Settled"), amount: null };
  const pays = balancePaisa < 0;
  const words = t(pays ? (isYou ? "You need to pay" : "Needs to pay") : isYou ? "You get back" : "Gets back");
  return { words, amount: t.taka(Math.abs(balancePaisa)) };
}

/** An amount with a clear minus when it comes off what someone pays. */
export const signed = (paisa: number, t: T) => `${paisa < 0 ? "− " : ""}${t.taka(Math.abs(paisa))}`;

/** What the money everyone pays is for. The amounts add up to `toCollectPaisa`. */
export const moneyGoes = (hisab: Hisab, t: T) =>
  [
    { title: t("House rent"), paisa: hisab.rentPaisa },
    { title: t("Bazar taken on credit, such as from a shop"), paisa: hisab.unpaidBazarPaisa - hisab.unsharedPaisa },
    { title: t("Bills"), paisa: hisab.unpaidBillPaisa },
    { title: t("Members who get money back"), paisa: hisab.toReturnPaisa },
    { title: t("Less deposits"), paisa: -hisab.depositPaisa },
  ].filter(({ paisa }) => paisa !== 0);
