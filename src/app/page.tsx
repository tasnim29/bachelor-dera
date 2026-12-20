import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Nav } from "@/components/app/nav";
import { db } from "@/db";
import { getUser } from "@/features/auth/session";
import { Landing } from "@/features/landing/landing";
import { getUpcoming } from "@/features/meals/service";
import { TodayMeals } from "@/features/meals/today-meals";
import { FindMess, WaitingForMess } from "@/features/mess/find-mess";
import { MessHome } from "@/features/mess/mess-home";
import { getMyMess, getMyRequest, listMesses } from "@/features/mess/service";

type Props = PageProps<"/">;

/** One address for everyone: the welcome page, finding a mess, or your own mess. */
async function Front({ searchParams }: Pick<Props, "searchParams">) {
  const user = await getUser();
  if (!user) return <Landing />;

  const [mess, upcoming] = await Promise.all([getMyMess(db, user.id), getUpcoming(db, user.id)]);
  if (mess) {
    return (
      <AppShell nav={<Nav current="/" />}>
        <MessHome mess={mess}>{upcoming && <TodayMeals upcoming={upcoming} />}</MessHome>
      </AppShell>
    );
  }

  const request = await getMyRequest(db, user.id);
  if (request) {
    return (
      <AppShell>
        <WaitingForMess messName={request.messName} />
      </AppShell>
    );
  }

  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 40) : "";
  return (
    <AppShell>
      <FindMess messes={await listMesses(db, search)} search={search} />
    </AppShell>
  );
}

export default function Page({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Front searchParams={searchParams} />
    </Suspense>
  );
}
