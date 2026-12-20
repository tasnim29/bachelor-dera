import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { UsernamePlate } from "@/features/auth/username-plate";
import { getMyInvites, getMyMess } from "@/features/mess/service";
import { CheckInvites, CreateMessForm, InviteCard } from "@/features/mess/start-forms";

export const metadata: Metadata = { title: "Join or create a mess" };

async function Start() {
  const user = await requireUser();
  const [mess, invites] = await Promise.all([getMyMess(db, user.id), getMyInvites(db, user.id)]);
  if (mess) redirect("/home");
  return (
    <>
      <h1 className="mb-7 text-4xl leading-tight font-bold break-words">Welcome, {user.name}</h1>
      <UsernamePlate username={user.username} />
      <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-12">
        <section aria-labelledby="join-title">
          <h2 id="join-title" className="text-2xl font-bold">
            Join your mess
          </h2>
          {invites.length > 0 ? (
            <ul className="divide-y divide-ink/15">
              {invites.map((invite) => (
                <InviteCard key={invite.id} invite={invite} />
              ))}
            </ul>
          ) : (
            <>
              <p className="mt-1 mb-4 text-lg text-muted">
                Tell your manager your username. Their invite will show up here.
              </p>
              <CheckInvites />
            </>
          )}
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
