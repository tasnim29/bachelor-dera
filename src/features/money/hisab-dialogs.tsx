"use client";

import { useState, type FormEvent } from "react";
import { BillArt } from "@/components/art/small";
import { DialogButton } from "@/components/ui/dialog-button";
import { textLink } from "@/components/ui/button";
import { Field, SelectField, inputStyle } from "@/components/ui/field";
import { parseTaka } from "@/lib/money";
import type { T } from "@/lib/i18n";
import { useT } from "@/lib/i18n/client";
import { saveBillAction, saveDepositAction, saveFixedBillsAction, saveRentsAction } from "./actions";
import { Choice, FormFooter, PeoplePicker, useSave } from "./form-parts";
import { splitBill } from "./hisab";
import { BILLS, BILL_KEYS, MAX_NAME, type BillKind } from "./kinds";
import type { Bill, Deposit, FixedBill, Person, Rent } from "./service";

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

type BillProps = Shared & { bill?: Bill; fixedBills: FixedBill[] };

export function BillDialog({ className, ...shared }: BillProps & { className: string }) {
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

function BillFields({ people, today, startDate, bill, fixedBills, close }: BillProps & Closing) {
  const t = useT();
  const { error, pending, save } = useSave(close);
  const [kind, setKind] = useState<BillKind>(bill?.kind ?? "electricity");
  const [amount, setAmount] = useState(bill ? String(bill.amountPaisa / 100) : "");
  const [payers, setPayers] = useState(() => bill?.shares.map((s) => s.membershipId) ?? people.map((p) => p.id));
  const paisa = parseTaka(amount);
  const shares = splitBill(paisa ?? 0, payers.length || 1);
  const share = t.taka(shares[0]);
  const same = shares.every((s) => s === shares[0]);
  const fixed = bill?.fixed ? bill : !bill && kind !== "other" && fixedBills.find((b) => b.kind === kind);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save(() =>
      // A fixed bill has no entry yet, so saving it adds one for this month.
      saveBillAction(bill && !bill.fixed ? bill.id : null, {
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
      {fixed && (
        <p className="rounded-control bg-lemon p-3">
          {t("{bill} is fixed at {amount} a month. What you save here counts instead, for this month only.", {
            bill: fixed.name ?? t(BILLS[fixed.kind]),
            amount: t.taka(fixed.amountPaisa),
          })}
        </p>
      )}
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
                amount: !same ? t("about {amount}", { amount: share }) : share,
              })
            : t("The bill is split equally.")}
        </p>
      </fieldset>
      <FormFooter
        error={error}
        pending={pending}
        save={save}
        submit={bill ? t("Save changes") : t("Save bill")}
        entry={bill && !bill.fixed ? { kind: "bill", id: bill.id } : undefined}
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

type FixedProps = { month: string; fixedBills: FixedBill[] };

/** For the manager: bills that are the same every month, written once. */
export function FixedBillsDialog({ className, ...props }: FixedProps & { className: string }) {
  const t = useT();
  return (
    <DialogButton label={t("Fixed bills")} title={t("Bills that are the same every month")} className={className}>
      {(close) => <FixedBillFields {...props} close={close} />}
    </DialogButton>
  );
}

const USUAL = ["gas", "wifi", "cook", "electricity"] as const;

function FixedBillFields({ month, fixedBills, close }: FixedProps & Closing) {
  const t = useT();
  const { error, pending, save } = useSave(close);
  const others = fixedBills.filter((bill) => bill.kind === "other");
  const [rows, setRows] = useState(others.length + 1);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const names = form.getAll("otherName").map(String);
    const amounts = form.getAll("otherAmount").map(String);
    save(() =>
      saveFixedBillsAction({
        month,
        bills: [
          ...USUAL.map((kind) => ({ kind, name: "", amount: String(form.get(kind)) })),
          ...names.map((name, i) => ({ kind: "other", name, amount: amounts[i] })),
        ],
      }),
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-muted">
        {t("Write them once. They count every month from {month} on, split equally, until you change them. Leave a bill empty if it changes each month.", {
          month: t.date(`${month}-01`, { month: "long" }),
        })}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {USUAL.map((kind) => {
          const bill = fixedBills.find((b) => b.kind === kind);
          return (
            <Field
              key={kind}
              label={t(BILLS[kind])}
              name={kind}
              inputMode="decimal"
              autoComplete="off"
              placeholder={t("Not fixed")}
              defaultValue={bill && bill.amountPaisa / 100}
            />
          );
        })}
      </div>
      <fieldset>
        <legend className="font-bold">{t("Other")}</legend>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="mt-2 grid grid-cols-[1fr_7rem] gap-2">
            <input
              name="otherName"
              aria-label={t("Name of bill {number}", { number: i + 1 })}
              placeholder={t("Such as rubbish")}
              defaultValue={others[i]?.name ?? ""}
              maxLength={MAX_NAME}
              autoComplete="off"
              className={inputStyle}
            />
            <input
              name="otherAmount"
              aria-label={t("Amount of bill {number}, in taka", { number: i + 1 })}
              placeholder={t("Taka")}
              defaultValue={others[i] ? others[i].amountPaisa / 100 : ""}
              inputMode="decimal"
              autoComplete="off"
              className={inputStyle}
            />
          </div>
        ))}
        {rows < 10 && (
          <button type="button" className={textLink} onClick={() => setRows(rows + 1)}>
            {t("Add another")}
          </button>
        )}
      </fieldset>
      <FormFooter error={error} pending={pending} save={save} submit={t("Save fixed bills")} />
    </form>
  );
}
