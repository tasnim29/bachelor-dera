import Form from "next/form";
import { HouseArt, PotArt } from "@/components/art/food";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Hero } from "@/components/ui/hero";
import { cancelRequestAction } from "./actions";
import type { MessListing } from "./service";
import { CreateMessForm, MessRow } from "./start-forms";

export function WaitingForMess({ messName }: { messName: string }) {
  return (
    <section aria-labelledby="waiting-title">
      <AutoRefresh />
      <Hero id="waiting-doodles" art={<PotArt className="mx-auto size-52 sm:my-10 sm:size-80" />}>
        <h1 id="waiting-title" className="text-4xl leading-none font-extrabold break-words sm:text-5xl">
          Waiting for {messName}
        </h1>
        <p className="mt-4 max-w-md text-lg font-semibold">
          The manager needs to accept you. This page opens your mess by itself.
        </p>
        <form action={cancelRequestAction} className="mt-6">
          <button className={button.quiet}>Cancel request</button>
        </form>
      </Hero>
    </section>
  );
}

export function FindMess({ messes, search }: { messes: MessListing[]; search: string }) {
  return (
    <div className="space-y-6">
      <Hero id="find-doodles" art={<HouseArt className="mx-auto size-44 sm:mt-6 sm:size-64" />}>
        <h1 id="find-title" className="text-5xl leading-none font-extrabold sm:text-6xl">
          Find your mess
        </h1>
        <p className="mt-3 max-w-sm text-lg font-semibold">Tap Join, and the manager lets you in.</p>
      </Hero>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
        <section aria-labelledby="find-title" className="min-w-0">
          {(search || messes.length > 6) && (
            <Form action="/" className="mb-5 flex items-end gap-3">
              <div className="min-w-0 flex-1">
                <Field label="Search by name" name="q" type="search" defaultValue={search} key={search} />
              </div>
              <button className={button.quiet}>Search</button>
            </Form>
          )}
          {messes.length > 0 ? (
            <ul className="space-y-3">
              {messes.map((item, i) => (
                <MessRow key={item.id} mess={item} order={Math.min(i, 10)} />
              ))}
            </ul>
          ) : (
            <div className="card grid justify-items-center bg-surface px-5 py-8 text-center">
              <PotArt className="size-32" />
              <p className="mt-4 text-lg font-bold">
                {search ? `No mess is called "${search}".` : "No messes yet. Create the first one."}
              </p>
            </div>
          )}
        </section>
        <section
          aria-labelledby="create-title"
          style={{ "--i": 2 } as React.CSSProperties}
          className="rise card bg-leaf p-5 sm:p-6"
        >
          <h2 id="create-title" className="mb-4 text-2xl leading-tight font-bold">
            Not in the list? Create your mess
          </h2>
          <CreateMessForm />
        </section>
      </div>
    </div>
  );
}
