import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { getMyMess } from "@/features/mess/service";
import { CreateMessForm, JoinMessForm } from "@/features/mess/start-forms";

export const metadata: Metadata = { title: "Join or create a mess" };

async function Start() {
  const user = await requireUser();
  if (await getMyMess(db, user.id)) redirect("/home");
  return (
    <>
      <h1 className="text-4xl leading-tight font-bold break-words">Welcome, {user.name}</h1>
      <div className="mt-9 grid gap-10 md:grid-cols-2 md:gap-12">
        <section aria-labelledby="join-title">
          <h2 id="join-title" className="mb-4 text-2xl font-bold">
            Join your mess
          </h2>
          <JoinMessForm />
        </section>
        <section
          aria-labelledby="create-title"
          className="border-t border-ink/15 pt-9 md:border-t-0 md:border-l md:pt-0 md:pl-12"
        >
          <h2 id="create-title" className="mb-4 text-2xl font-bold">
            Or start a new one
          </h2>
          <CreateMessForm />
        </section>
      </div>
    </>
  );
}

export default function StartPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Start />
    </Suspense>
  );
}
