import Form from "next/form";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { cancelRequestAction } from "./actions";
import type { MessListing } from "./service";
import { CreateMessForm, MessRow } from "./start-forms";

export function WaitingForMess({ messName }: { messName: string }) {
  return (
    <Panel className="rise">
      <AutoRefresh />
      <section aria-labelledby="waiting-title" className="px-5 py-14 sm:px-8 sm:py-20">
        <h1
          id="waiting-title"
          className="max-w-xl text-4xl leading-[1.05] font-semibold tracking-tight break-words sm:text-5xl"
        >
          Waiting for {messName}
        </h1>
        <p className="mt-4 max-w-md text-lg text-panel-muted">
          The manager needs to accept you. This page opens your mess by itself.
        </p>
        <form action={cancelRequestAction} className="mt-7">
          <button className={button.onPanelQuiet}>Cancel request</button>
        </form>
      </section>
    </Panel>
  );
}

export function FindMess({ messes, search }: { messes: MessListing[]; search: string }) {
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_22rem]">
      <section aria-labelledby="find-title" className="rise min-w-0">
        <h1 id="find-title" className="text-4xl leading-tight font-semibold tracking-tight">
          Find your mess
        </h1>
        {(search || messes.length > 6) && (
          <Form action="/" className="mt-5 flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <Field label="Search by name" name="q" type="search" defaultValue={search} key={search} />
            </div>
            <button className={button.quiet}>Search</button>
          </Form>
        )}
        {messes.length > 0 ? (
          <ul className="mt-5 divide-y divide-line rounded-card border border-line bg-surface px-4 sm:px-5">
            {messes.map((item) => (
              <MessRow key={item.id} mess={item} />
            ))}
          </ul>
        ) : (
          <p className="mt-5 text-lg text-muted">
            {search ? `No mess is called "${search}".` : "No messes yet. Create the first one."}
          </p>
        )}
      </section>
      <section
        aria-labelledby="create-title"
        style={{ "--i": 2 } as React.CSSProperties}
        className="rise rounded-card border border-line bg-surface p-5"
      >
        <h2 id="create-title" className="mb-4 text-xl font-semibold">
          Not in the list? Create your mess
        </h2>
        <CreateMessForm />
      </section>
    </div>
  );
}
