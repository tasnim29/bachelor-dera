import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Nav } from "@/components/app/nav";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { pageTitle } from "@/lib/i18n/server";
import { MealsPage } from "@/features/meals/meals-page";
import { getMonth, getUpcoming } from "@/features/meals/service";

export const generateMetadata = pageTitle("Meals");

type Props = PageProps<"/[lang]/meals">;

async function Meals({ searchParams }: Pick<Props, "searchParams">) {
  const user = await requireUser();
  const { month: wanted } = await searchParams;
  const [upcoming, month] = await Promise.all([
    getUpcoming(db, user.id),
    getMonth(db, user.id, typeof wanted === "string" ? wanted : undefined),
  ]);
  if (!upcoming || !month) redirect("/");
  return <MealsPage upcoming={upcoming} month={month} />;
}

export default function Page({ searchParams }: Props) {
  return (
    <AppShell nav={<Nav current="/meals" />}>
      <Suspense fallback={<Loading />}>
        <Meals searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
