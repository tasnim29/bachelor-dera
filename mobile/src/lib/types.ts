// What the API sends back, built from the website's own types.
import type { Hisab } from "@/features/money/hisab";
import type { RateChange } from "@/features/money/rate-change";
import type { MoneyMonth } from "@/features/money/service";
import type { Wrapped } from "@/features/money/wrapped";

export type Money = {
  money: MoneyMonth;
  hisab: Hisab;
  rateChange: { change: RateChange; previous: string } | null;
  wrapped: Wrapped;
  before: { month: string; ratePaisa: number } | null;
};
