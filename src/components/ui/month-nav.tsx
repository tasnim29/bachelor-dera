import Link from "next/link";
import { addMonths } from "@/lib/dates";
import { textLink } from "./button";

type Props = { path: "/meals" | "/bazar" | "/hisab" | "/hisab/report"; month: string; firstMonth: string; thisMonth: string };

/** Links to the month before and after, where there are any. */
export function MonthNav({ path, month, firstMonth, thisMonth }: Props) {
  return (
    <div className="flex gap-5">
      {month > firstMonth && (
        <Link href={`${path}?month=${addMonths(month, -1)}`} scroll={false} className={textLink}>
          Previous month
        </Link>
      )}
      {month < thisMonth && (
        <Link href={`${path}?month=${addMonths(month, 1)}`} scroll={false} className={textLink}>
          Next month
        </Link>
      )}
    </div>
  );
}
