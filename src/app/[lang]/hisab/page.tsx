import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Nav } from "@/components/app/nav";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { pageTitle } from "@/lib/i18n/server";
import { workOutHisab } from "@/features/money/hisab";
import { HisabPage } from "@/features/money/hisab-page";
import { getMonthPair } from "@/features/money/insights";

export const generateMetadata = pageTitle("Hisab");

type Props = PageProps<"/[lang]/hisab">;

async function Hisab({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireUser();
  const { month } = await searchParams;
  const wanted = typeof month === "string" ? month : undefined;
  const pair = await getMonthPair(db, user.id, wanted);
  if (!pair) redirect("/");
  const { money, meals, previous, rateChange } = pair;
  return (
    <HisabPage
      money={money}
      hisab={workOutHisab(money, meals)}
      rateChange={rateChange && previous && { change: rateChange, previous: previous.money.month }}
    />
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <AppShell nav={<Nav current="/hisab" />}>
      <Suspense fallback={<Loading />}>
        <Hisab searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
