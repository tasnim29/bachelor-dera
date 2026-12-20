import type { Metadata } from "next";
import Form from "next/form";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Loading } from "@/components/ui/loading";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { UsernameLine } from "@/features/auth/username-line";
import { cancelRequestAction } from "@/features/mess/actions";
import { getMyMess, getMyRequest, listMesses } from "@/features/mess/service";
import { CreateMessForm, MessRow } from "@/features/mess/start-forms";

export const metadata: Metadata = { title: "Find your mess" };

type Search = PageProps<"/start">["searchParams"];

function Waiting({ messName }: { messName: string }) {
  return (
    <section
      aria-labelledby="waiting-title"
      className="rounded-lg border-4 border-double border-ink bg-marigold px-5 py-6 text-center"
    >
      <AutoRefresh />
      <h1 id="waiting-title" className="text-3xl leading-tight font-bold text-balance break-words">
        Waiting for {messName}
      </h1>
      <p className="mt-2 text-lg">The manager needs to accept you. This page opens your mess by itself.</p>
      <form action={cancelRequestAction} className="mt-4">
        <button className={button.quiet}>Cancel request</button>
      </form>
    </section>
  );
}

async function Start({ searchParams }: { searchParams: Search }) {
  const user = await requireUser();
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 40) : "";
  const [mess, request, messes] = await Promise.all([
    getMyMess(db, user.id),
    getMyRequest(db, user.id),
    listMesses(db, search),
  ]);
  if (mess) redirect("/home");
  if (request) return <Waiting messName={request.messName} />;

  return (
    <div className="space-y-12">
      <section aria-labelledby="find-title">
        <h1 id="find-title" className="text-4xl leading-tight font-bold">
          Find your mess
        </h1>
        <UsernameLine username={user.username} />
        {(search || messes.length > 6) && (
          <Form action="/start" className="mt-5 flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <Field label="Search by name" name="q" type="search" defaultValue={search} key={search} />
            </div>
            <button className={button.quiet}>Search</button>
          </Form>
        )}
        {messes.length > 0 ? (
          <ul className="mt-5 divide-y divide-ink/15 border-y border-ink/15">
            {messes.map((item) => (
              <MessRow key={item.id} mess={item} />
            ))}
          </ul>
        ) : (
          <p className="mt-5 text-lg text-muted">
            {search ? `No mess is called "${search}".` : "No messes yet. Create the first one below."}
          </p>
        )}
      </section>

      <section aria-labelledby="create-title">
        <h2 id="create-title" className="mb-4 text-2xl font-bold">
          Not in the list? Create your mess
        </h2>
        <CreateMessForm />
      </section>
    </div>
  );
}

export default function StartPage({ searchParams }: PageProps<"/start">) {
  return (
    <Suspense fallback={<Loading />}>
      <Start searchParams={searchParams} />
    </Suspense>
  );
}
