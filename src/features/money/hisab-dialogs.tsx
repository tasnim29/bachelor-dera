"use client";

import { useState, type FormEvent } from "react";
import { BillArt } from "@/components/art/small";
import { DialogButton } from "@/components/ui/dialog-button";
import { Field, SelectField } from "@/components/ui/field";
import { formatDate } from "@/lib/dates";
import { formatTaka, parseTaka } from "@/lib/money";
import { saveBillAction, saveDepositAction, saveRentsAction } from "./actions";
import { Choice, FormFooter, PeoplePicker, useSave } from "./form-parts";
import { BILLS, BILL_KEYS, MAX_NAME, type BillKind } from "./kinds";
import type { Bill, Deposit, Person, Rent } from "./service";

type Shared = { people: Person[]; today: string; startDate: string };
type Closing = { close: () => void };

const who = (person: Person) => (person.isYou ? "You" : person.name);
const amountProps = { label: "Amount in taka", name: "amount", inputMode: "decimal", autoComplete: "off", required: true } as const;

export function DepositDialog({ className, ...shared }: Shared & { className: string; deposit?: Deposit }) {
  const { deposit } = shared;
  return (
    <DialogButton
      label={deposit ? "Edit" : "Add deposit"}
      ariaLabel={deposit && `Edit deposit of ${formatTaka(deposit.amountPaisa)}`}
      title={deposit ? "Edit deposit" : "Who gave money?"}
      className={className}
    >
      {(close) => <DepositFields {...shared} close={close} />}
    </DialogButton>
  );
}

function DepositFields({ people, today, startDate, deposit, close }: Shared & Closing & { deposit?: Deposit }) {
  const { error, pending, save } = useSave(close);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name));
    save(() =>
      saveDepositAction(deposit?.id ?? null, {
        date: read("date"),
        membershipId: read("person"),
        amount: read("amount"),
      }),
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <SelectField label="Person" name="person" defaultValue={deposit?.membershipId ?? people.find((p) => p.isYou)?.id}>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {who(p)}
          </option>
        ))}
      </SelectField>
      <Field {...amountProps} defaultValue={deposit && deposit.amountPaisa / 100} />
      <Field label="Date" name="date" type="date" max={today} defaultValue={deposit?.date ?? startDate} required />
      <FormFooter
        error={error}
        pending={pending}
        save={save}
        submit={deposit ? "Save changes" : "Save deposit"}
        entry={deposit && { kind: "deposit", id: deposit.id }}
      />
    </form>
  );
}

export function BillDialog({ className, ...shared }: Shared & { className: string; bill?: Bill }) {
  const { bill } = shared;
  return (
    <DialogButton
      label={bill ? "Edit" : "Add bill"}
      ariaLabel={bill && `Edit ${bill.name ?? BILLS[bill.kind]} bill`}
      title={bill ? "Edit bill" : "Add a shared bill"}
      className={className}
    >
      {(close) => <BillFields {...shared} close={close} />}
    </DialogButton>
  );
}

function BillFields({ people, today, startDate, bill, close }: Shared & Closing & { bill?: Bill }) {
  const { error, pending, save } = useSave(close);
  const [kind, setKind] = useState<BillKind>(bill?.kind ?? "electricity");
  const [amount, setAmount] = useState(bill ? String(bill.amountPaisa / 100) : "");
  const [payers, setPayers] = useState(() => bill?.shares.map((s) => s.membershipId) ?? people.map((p) => p.id));
  const paisa = parseTaka(amount);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save(() =>
      saveBillAction(bill?.id ?? null, {
        date: String(form.get("date")),
        name: String(form.get("name") ?? ""),
        kind,
        amount,
        paidBy: String(form.get("paidBy")),
        memberIds: payers,
      }),
    );
  }

  // Rent has its own form. Bills saved as rent before that can still be edited.
  const kinds = BILL_KEYS.filter((key) => key !== "rent" || bill?.kind === "rent");

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 font-bold">What is it for?</legend>
        <div className="grid grid-cols-3 gap-2">
          {kinds.map((key) => (
            <Choice key={key} name="kind" value={key} checked={kind === key} onChoose={() => setKind(key)}>
              <span className="grid justify-items-center gap-1 text-sm">
                <BillArt name={key} className="size-9" />
                {BILLS[key]}
              </span>
            </Choice>
          ))}
        </div>
      </fieldset>
      {kind === "other" && (
        <Field label="Name" name="name" defaultValue={bill?.name ?? ""} maxLength={MAX_NAME} autoComplete="off" required />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field {...amountProps} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Field label="Date" name="date" type="date" max={today} defaultValue={bill?.date ?? startDate} required />
      </div>
      <SelectField
        label="Who paid it?"
        name="paidBy"
        defaultValue={bill ? (bill.paidBy ?? "") : people.find((p) => p.isYou)?.id}
      >
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {who(p)}
          </option>
        ))}
        <option value="">No member yet</option>
      </SelectField>
      <fieldset>
        <legend className="mb-2 font-bold">Who shares it?</legend>
        <PeoplePicker people={people} chosen={payers} onChange={setPayers} />
        <p aria-live="polite" className="mt-2 text-muted">
          {paisa && payers.length
            ? `${payers.length} ${payers.length === 1 ? "person pays" : "people pay"} ${paisa % payers.length ? "about " : ""}${formatTaka(Math.floor(paisa / payers.length))} each.`
            : "The bill is split equally."}
        </p>
      </fieldset>
      <FormFooter
        error={error}
        pending={pending}
        save={save}
        submit={bill ? "Save changes" : "Save bill"}
        entry={bill && { kind: "bill", id: bill.id }}
      />
    </form>
  );
}

type RentProps = { month: string; people: Person[]; rents: Rent[]; isManager: boolean };

/** The manager sets everyone's rent. Members set their own. */
export function RentDialog({ className, ...props }: RentProps & { className: string }) {
  const title = props.isManager ? "Set everyone's rent" : "Set your rent";
  return (
    <DialogButton label={props.rents.length ? "Change rent" : "Set rent"} title={title} className={className}>
      {(close) => <RentFields {...props} close={close} />}
    </DialogButton>
  );
}

function RentFields({ month, people, rents, isManager, close }: RentProps & Closing) {
  const { error, pending, save } = useSave(close);
  const shown = isManager ? people : people.filter((p) => p.isYou);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save(() =>
      saveRentsAction({ month, rents: shown.map((p) => ({ membershipId: p.id, amount: String(form.get(p.id)) })) }),
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-muted">
        Rent for one month, in taka. It stays the same from {formatDate(`${month}-01`, { month: "long" })} on, until
        someone changes it.
      </p>
      {shown.map((p) => {
        const rent = rents.find((r) => r.membershipId === p.id);
        return (
          <Field
            key={p.id}
            label={isManager ? who(p) : "Your rent"}
            name={p.id}
            inputMode="decimal"
            autoComplete="off"
            placeholder="No rent"
            defaultValue={rent && rent.amountPaisa / 100}
          />
        );
      })}
      <FormFooter error={error} pending={pending} save={save} submit="Save rent" />
    </form>
  );
}
