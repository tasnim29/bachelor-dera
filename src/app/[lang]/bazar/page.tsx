import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Nav } from "@/components/app/nav";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { pageTitle } from "@/lib/i18n/server";
import { getMonth } from "@/features/meals/service";
import { BazarPage } from "@/features/money/bazar-page";
import { getSchedule } from "@/features/money/duties";
import { mealRate } from "@/features/money/kinds";
import { getMoney } from "@/features/money/service";

export const generateMetadata = pageTitle("Bazar");

type Props = PageProps<"/[lang]/bazar">;

async function Bazar({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireUser();
  const { month } = await searchParams;
  const wanted = typeof month === "string" ? month : undefined;
  const [money, meals, schedule] = await Promise.all([
    getMoney(db, user.id, wanted),
    getMonth(db, user.id, wanted),
    getSchedule(db, user.id),
  ]);
  if (!money || !meals || !schedule) redirect("/");
  return <BazarPage money={money} rate={mealRate(money.bazarPaisa, meals.total)} schedule={schedule} />;
}

export default function Page({ searchParams }: Props) {
  return (
    <AppShell nav={<Nav current="/bazar" />}>
      <Suspense fallback={<Loading />}>
        <Bazar searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
