import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Nav } from "@/components/app/nav";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { getMyMess } from "@/features/mess/service";
import { getMonthPair } from "@/features/money/insights";
import { mealRate } from "@/features/money/kinds";
import { wrapMonth } from "@/features/money/wrapped";
import { WrappedPage } from "@/features/money/wrapped-page";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Mess Wrapped");

type Props = PageProps<"/[lang]/hisab/wrapped">;

async function Wrapped({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireUser();
  const { month } = await searchParams;
  const [mess, pair] = await Promise.all([
    getMyMess(db, user.id),
    getMonthPair(db, user.id, typeof month === "string" ? month : undefined),
  ]);
  if (!mess || !pair) redirect("/");
  const { money, meals, previous } = pair;
  const beforeRate = previous && mealRate(previous.money.bazarPaisa, previous.meals.total);
  return (
    <WrappedPage
      messName={mess.name}
      wrapped={wrapMonth(money, meals)}
      firstMonth={money.firstMonth}
      thisMonth={money.today.slice(0, 7)}
      before={previous && beforeRate !== null ? { month: previous.money.month, ratePaisa: beforeRate } : null}
    />
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <AppShell nav={<Nav current="/hisab" />}>
      <Suspense fallback={<Loading />}>
        <Wrapped searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
