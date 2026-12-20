"use client";

import { useState, type FormEvent } from "react";
import { BillArt } from "@/components/art/small";
import { DialogButton } from "@/components/ui/dialog-button";
import { Field, SelectField } from "@/components/ui/field";
import { parseTaka } from "@/lib/money";
import type { T } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { saveBillAction, saveDepositAction, saveRentsAction } from "./actions";
import { Choice, FormFooter, PeoplePicker, useSave } from "./form-parts";
import { BILLS, BILL_KEYS, MAX_NAME, type BillKind } from "./kinds";
import type { Bill, Deposit, Person, Rent } from "./service";

type Shared = { people: Person[]; today: string; startDate: string };
type Closing = { close: () => void };

const who = (person: Person, t: T) => (person.isYou ? t("You") : person.name);
const amountProps = { name: "amount", inputMode: "decimal", autoComplete: "off", required: true } as const;

export function DepositDialog({ className, ...shared }: Shared & { className: string; deposit?: Deposit }) {
  const t = useT();
  const { deposit } = shared;
  return (
    <DialogButton
      label={deposit ? t("Edit") : t("Add deposit")}
      ariaLabel={deposit && t("Edit deposit of {amount}", { amount: t.taka(deposit.amountPaisa) })}
      title={deposit ? t("Edit deposit") : t("Who gave money?")}
      className={className}
    >
      {(close) => <DepositFields {...shared} close={close} />}
    </DialogButton>
  );
}

function DepositFields({ people, today, startDate, deposit, close }: Shared & Closing & { deposit?: Deposit }) {
  const t = useT();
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
      <SelectField label={t("Person")} name="person" defaultValue={deposit?.membershipId ?? people.find((p) => p.isYou)?.id}>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {who(p, t)}
          </option>
        ))}
      </SelectField>
      <Field {...amountProps} label={t("Amount in taka")} defaultValue={deposit && deposit.amountPaisa / 100} />
      <Field label={t("Date")} name="date" type="date" max={today} defaultValue={deposit?.date ?? startDate} required />
      <FormFooter
        error={error}
        pending={pending}
        save={save}
        submit={deposit ? t("Save changes") : t("Save deposit")}
        entry={deposit && { kind: "deposit", id: deposit.id }}
      />
    </form>
  );
}

export function BillDialog({ className, ...shared }: Shared & { className: string; bill?: Bill }) {
  const t = useT();
  const { bill } = shared;
  return (
    <DialogButton
      label={bill ? t("Edit") : t("Add bill")}
      ariaLabel={bill && t("Edit {bill} bill", { bill: bill.name ?? t(BILLS[bill.kind]) })}
      title={bill ? t("Edit bill") : t("Add a shared bill")}
      className={className}
    >
      {(close) => <BillFields {...shared} close={close} />}
    </DialogButton>
  );
}

function BillFields({ people, today, startDate, bill, close }: Shared & Closing & { bill?: Bill }) {
  const t = useT();
  const { error, pending, save } = useSave(close);
  const [kind, setKind] = useState<BillKind>(bill?.kind ?? "electricity");
  const [amount, setAmount] = useState(bill ? String(bill.amountPaisa / 100) : "");
  const [payers, setPayers] = useState(() => bill?.shares.map((s) => s.membershipId) ?? people.map((p) => p.id));
  const paisa = parseTaka(amount);
  const share = t.taka(Math.floor((paisa ?? 0) / (payers.length || 1)));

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
        <legend className="mb-2 font-bold">{t("What is it for?")}</legend>
        <div className="grid grid-cols-3 gap-2">
          {kinds.map((key) => (
            <Choice key={key} name="kind" value={key} checked={kind === key} onChoose={() => setKind(key)}>
              <span className="grid justify-items-center gap-1 text-sm">
                <BillArt name={key} className="size-9" />
                {t(BILLS[key])}
              </span>
            </Choice>
          ))}
        </div>
      </fieldset>
      {kind === "other" && (
        <Field label={t("Name")} name="name" defaultValue={bill?.name ?? ""} maxLength={MAX_NAME} autoComplete="off" required />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field {...amountProps} label={t("Amount in taka")} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Field label={t("Date")} name="date" type="date" max={today} defaultValue={bill?.date ?? startDate} required />
      </div>
      <SelectField
        label={t("Who paid it?")}
        name="paidBy"
        defaultValue={bill ? (bill.paidBy ?? "") : people.find((p) => p.isYou)?.id}
      >
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {who(p, t)}
          </option>
        ))}
        <option value="">{t("No member yet")}</option>
      </SelectField>
      <fieldset>
        <legend className="mb-2 font-bold">{t("Who shares it?")}</legend>
        <PeoplePicker people={people} chosen={payers} onChange={setPayers} />
        <p aria-live="polite" className="mt-2 text-muted">
          {paisa && payers.length
            ? t(payers.length === 1 ? "{count} person pays {amount}." : "{count} people pay {amount} each.", {
                count: payers.length,
                amount: paisa % payers.length ? t("about {amount}", { amount: share }) : share,
              })
            : t("The bill is split equally.")}
        </p>
      </fieldset>
      <FormFooter
        error={error}
        pending={pending}
        save={save}
        submit={bill ? t("Save changes") : t("Save bill")}
        entry={bill && { kind: "bill", id: bill.id }}
      />
    </form>
  );
}

type RentProps = { month: string; people: Person[]; rents: Rent[]; isManager: boolean };

/** The manager sets everyone's rent. Members set their own. */
export function RentDialog({ className, ...props }: RentProps & { className: string }) {
  const t = useT();
  const title = props.isManager ? t("Set everyone's rent") : t("Set your rent");
  return (
    <DialogButton label={props.rents.length ? t("Change rent") : t("Set rent")} title={title} className={className}>
      {(close) => <RentFields {...props} close={close} />}
    </DialogButton>
  );
}

function RentFields({ month, people, rents, isManager, close }: RentProps & Closing) {
  const t = useT();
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
        {t("Rent for one month, in taka. It stays the same from {month} on, until someone changes it.", {
          month: t.date(`${month}-01`, { month: "long" }),
        })}
      </p>
      {shown.map((p) => {
        const rent = rents.find((r) => r.membershipId === p.id);
        return (
          <Field
            key={p.id}
            label={isManager ? who(p, t) : t("Your rent")}
            name={p.id}
            inputMode="decimal"
            autoComplete="off"
            placeholder={t("No rent")}
            defaultValue={rent && rent.amountPaisa / 100}
          />
        );
      })}
      <FormFooter error={error} pending={pending} save={save} submit={t("Save rent")} />
    </form>
  );
}
