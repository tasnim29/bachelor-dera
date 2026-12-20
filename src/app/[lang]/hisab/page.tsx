import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Nav } from "@/components/app/nav";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { pageTitle } from "@/lib/i18n/server";
import { getMonth } from "@/features/meals/service";
import { workOutHisab } from "@/features/money/hisab";
import { HisabPage } from "@/features/money/hisab-page";
import { getMoney } from "@/features/money/service";

export const generateMetadata = pageTitle("Hisab");

type Props = PageProps<"/[lang]/hisab">;

async function Hisab({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireUser();
  const { month } = await searchParams;
  const wanted = typeof month === "string" ? month : undefined;
  const [money, meals] = await Promise.all([getMoney(db, user.id, wanted), getMonth(db, user.id, wanted)]);
  if (!money || !meals) redirect("/");
  return <HisabPage money={money} hisab={workOutHisab(money, meals)} />;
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
