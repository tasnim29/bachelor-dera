import Link from "next/link";
import { addMonths } from "@/lib/dates";
import { getT } from "@/lib/i18n/server";
import { textLink } from "./button";

type Props = { path: "/meals" | "/bazar" | "/hisab" | "/hisab/report" | "/hisab/wrapped"; month: string; firstMonth: string; thisMonth: string };

/** Links to the month before and after, where there are any. */
export async function MonthNav({ path, month, firstMonth, thisMonth }: Props) {
  const t = await getT();
  return (
    <div className="flex gap-5">
      {month > firstMonth && (
        <Link href={`${path}?month=${addMonths(month, -1)}`} scroll={false} className={textLink}>
          {t("Previous month")}
        </Link>
      )}
      {month < thisMonth && (
        <Link href={`${path}?month=${addMonths(month, 1)}`} scroll={false} className={textLink}>
          {t("Next month")}
        </Link>
      )}
    </div>
  );
}
