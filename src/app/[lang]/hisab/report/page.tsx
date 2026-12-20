import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Nav } from "@/components/app/nav";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { pageTitle } from "@/lib/i18n/server";
import { getMonth } from "@/features/meals/service";
import { getMyMess } from "@/features/mess/service";
import { workOutHisab } from "@/features/money/hisab";
import { ReportPage } from "@/features/money/report-page";
import { getMoney } from "@/features/money/service";

export const generateMetadata = pageTitle("Month report");

type Props = PageProps<"/[lang]/hisab/report">;

async function Report({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireUser();
  const { month } = await searchParams;
  const wanted = typeof month === "string" ? month : undefined;
  const [mess, money, meals] = await Promise.all([
    getMyMess(db, user.id),
    getMoney(db, user.id, wanted),
    getMonth(db, user.id, wanted),
  ]);
  if (!mess || !money || !meals) redirect("/");
  return <ReportPage messName={mess.name} money={money} hisab={workOutHisab(money, meals)} />;
}

export default function Page({ searchParams }: Props) {
  return (
    <AppShell nav={<Nav current="/hisab" />}>
      <Suspense fallback={<Loading />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
