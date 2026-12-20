import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { MessHome } from "@/features/mess/mess-home";
import { getMyMess } from "@/features/mess/service";
import { TabBar } from "./tab-bar";

export const metadata: Metadata = { title: "Home" };

async function Home() {
  const user = await requireUser();
  const mess = await getMyMess(db, user.id);
  if (!mess) redirect("/start");
  return <MessHome mess={mess} />;
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<Loading />}>
        <Home />
      </Suspense>
      <TabBar />
    </>
  );
}
