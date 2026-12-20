import Link from "next/link";
import { BasketArt } from "@/components/art/food";
import { formatDate } from "@/lib/dates";
import type { Schedule } from "./duties";

/** Today's shopper and your next turn, for the home page. Nothing until there is a schedule. */
export function DutyToday({ schedule: { today, people, months } }: { schedule: Schedule }) {
  const coming = months.flatMap((m) => m.duties).filter((d) => d.date >= today);
  const shopper = coming[0]?.date === today && people.find((p) => p.id === coming[0].membershipId);
  const mine = coming.find((d) => d.date > today && people.find((p) => p.id === d.membershipId)?.isYou);
  if (!shopper && !mine) return null;
  return (
    <Link href="/bazar" className="rise card lift flex items-center gap-4 bg-lemon px-4 py-3 sm:px-6">
      <BasketArt className="art size-14 shrink-0" />
      <span className="min-w-0">
        {shopper && (
          <span className="block font-display text-xl leading-tight font-bold break-words">
            {shopper.isYou ? "It's your bazar day today" : `@${shopper.username} does the bazar today`}
          </span>
        )}
        {mine && (
          <span className="font-semibold">
            Your next bazar day is {formatDate(mine.date, { weekday: "long", day: "numeric", month: "long" })}
          </span>
        )}
      </span>
    </Link>
  );
}
