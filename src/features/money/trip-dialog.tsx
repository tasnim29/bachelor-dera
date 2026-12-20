"use client";

import { useRef, useState, type FormEvent } from "react";
import { CategoryArt } from "@/components/art/small";
import { RollingNumber } from "@/components/ui/rolling-number";
import { DialogButton } from "@/components/ui/dialog-button";
import { Field, SelectField, inputStyle } from "@/components/ui/field";
import { parseTaka } from "@/lib/money";
import { useT } from "@/lib/i18n/client";
import { saveTripAction } from "./actions";
import { Choice, FormFooter, useSave } from "./form-parts";
import { CATEGORIES, CATEGORY_KEYS, MAX_LINES, MAX_NAME, type Category } from "./kinds";
import type { PaidFrom, Person, Trip } from "./service";

type Shared = {
  people: Person[];
  myId: string;
  isManager: boolean;
  usesDeposits: boolean;
  /** The newest day that can be chosen, and the day a new trip starts on. */
  today: string;
  startDate: string;
  trip?: Trip;
};
type Line = { key: number; category: Category; name: string; amount: string; quantity: string };

export function TripDialog({ className, ...shared }: Shared & { className: string }) {
  const t = useT();
  const { trip } = shared;
  return (
    <DialogButton
      label={trip ? t("Edit") : t("Add bazar")}
      ariaLabel={trip && t("Edit bazar of {amount}", { amount: t.taka(trip.totalPaisa) })}
      title={trip ? t("Edit bazar") : t("Add bazar")}
      className={className}
    >
      {(close) => <TripForm {...shared} close={close} />}
    </DialogButton>
  );
}

function TripForm({ people, myId, isManager, usesDeposits, today, startDate, trip, close }: Shared & { close: () => void }) {
  const t = useT();
  const { error, pending, save } = useSave(close);
  const [shopperId, setShopperId] = useState(trip?.shopperId ?? myId);
  const [paidFrom, setPaidFrom] = useState<PaidFrom>(trip?.paidFrom ?? "mess");
  const nextKey = useRef(trip?.items.length ?? 0);
  const [lines, setLines] = useState<Line[]>(
    () =>
      trip?.items.map((item, key) => ({
        key,
        category: item.category,
        name: item.name ?? "",
        amount: String(item.amountPaisa / 100),
        quantity: item.quantityMilli ? String(item.quantityMilli / 1000) : "",
      })) ?? [],
  );
  const [newest, setNewest] = useState<number | null>(null);
  const total = lines.reduce((sum, line) => sum + (parseTaka(line.amount) ?? 0), 0);
  const shopper = people.find((p) => p.id === shopperId);

  function add(category: Category) {
    const key = nextKey.current++;
    setNewest(key);
    setLines((now) => [...now, { key, category, name: "", amount: "", quantity: "" }]);
  }
  const change = (key: number, part: Partial<Line>) =>
    setLines((now) => now.map((line) => (line.key === key ? { ...line, ...part } : line)));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = String(new FormData(event.currentTarget).get("date"));
    const items = lines.map(({ category, name, amount, quantity }) => ({ category, name, amount, quantity }));
    save(() => saveTripAction(trip?.id ?? null, { date, shopperId, paidFrom, items }));
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset>
        <legend className="font-bold">{t("What did you buy?")}</legend>
        <div className="mt-2 grid grid-cols-4 gap-1.5 sm:grid-cols-5">
          {CATEGORY_KEYS.map((category) => (
            <button
              key={category}
              type="button"
              disabled={lines.length >= MAX_LINES}
              onClick={() => add(category)}
              className="group flex min-w-0 cursor-pointer flex-col items-center rounded-control bg-raised px-0.5 py-2 text-center text-xs leading-tight font-bold transition hover:bg-peach active:scale-90"
            >
              <CategoryArt
                name={category}
                className="mb-1 size-9 transition-transform duration-300 ease-spring group-hover:scale-115 group-hover:-rotate-6"
              />
              {t(CATEGORIES[category].label)}
            </button>
          ))}
        </div>
      </fieldset>

      {lines.length > 0 && (
        <ul className="space-y-2">
          {lines.map(({ key, category, name, amount, quantity }) => {
            const { unit: unitName } = CATEGORIES[category];
            const label = t(CATEGORIES[category].label);
            const unit = unitName && t(unitName);
            return (
              <li key={key} className="rise rounded-control bg-lemon p-2.5">
                <div className="flex items-center gap-2">
                  <CategoryArt name={category} className="size-8" />
                  <input
                    aria-label={t("Which {item}, optional", { item: label.toLowerCase() })}
                    placeholder={label}
                    value={name}
                    maxLength={MAX_NAME}
                    onChange={(e) => change(key, { name: e.target.value })}
                    className="min-h-11 min-w-0 flex-1 rounded-control bg-transparent px-2 font-bold outline-none placeholder:text-ink focus:bg-surface focus:ring-2 focus:ring-accent"
                  />
                  <button
                    type="button"
                    aria-label={t("Remove {item}", { item: label.toLowerCase() })}
                    onClick={() => setLines((now) => now.filter((line) => line.key !== key))}
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-xl font-bold text-muted hover:bg-surface hover:text-ink"
                  >
                    ×
                  </button>
                </div>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <label className="relative">
                    <span className="sr-only">{t("Price of {item}, in taka", { item: label.toLowerCase() })}</span>
                    <span aria-hidden="true" className="absolute top-3 left-3 font-bold text-muted">
                      ৳
                    </span>
                    <input
                      inputMode="decimal"
                      autoComplete="off"
                      autoFocus={key === newest}
                      required
                      placeholder={t("Price")}
                      value={amount}
                      onChange={(e) => change(key, { amount: e.target.value })}
                      className={`${inputStyle} pl-8`}
                    />
                  </label>
                  {unit && (
                    <label className="relative">
                      <span className="sr-only">
                        {t("{unit} of {item}, optional", { unit, item: label.toLowerCase() })}
                      </span>
                      <input
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder={t("Optional")}
                        value={quantity}
                        onChange={(e) => change(key, { quantity: e.target.value })}
                        className={`${inputStyle} pr-12`}
                      />
                      <span aria-hidden="true" className="absolute top-3 right-3 font-bold text-muted">
                        {unit}
                      </span>
                    </label>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("Date")} name="date" type="date" max={today} defaultValue={trip?.date ?? startDate} required />
        {isManager && (
          <SelectField
            label={t("Who went?")}
            name="shopper"
            value={shopperId}
            onChange={(e) => setShopperId(e.target.value)}
          >
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.isYou ? t("You") : p.name}
              </option>
            ))}
          </SelectField>
        )}
      </div>

      <fieldset>
        <legend className="mb-2 font-bold">{t("Who paid?")}</legend>
        <div className="grid grid-cols-2 gap-2">
          <Choice name="paidFrom" value="mess" checked={paidFrom === "mess"} onChoose={() => setPaidFrom("mess")}>
            {usesDeposits ? t("Mess fund") : t("Store, to pay later")}
          </Choice>
          <Choice
            name="paidFrom"
            value="shopper"
            checked={paidFrom === "shopper"}
            onChoose={() => setPaidFrom("shopper")}
          >
            {shopper?.isYou ? t("I did") : shopper?.name}
          </Choice>
        </div>
        {paidFrom === "shopper" && (
          <p className="mt-2 text-sm text-muted">
            {shopper?.isYou
              ? t("This comes off what you pay this month.")
              : t("This comes off what {name} pays this month.", { name: shopper?.name ?? "" })}
          </p>
        )}
      </fieldset>

      <FormFooter
        error={error}
        pending={pending}
        save={save}
        submit={trip ? t("Save changes") : t("Save bazar")}
        entry={trip && { kind: "trip", id: trip.id }}
      >
        <p className="flex items-center justify-between text-lg font-bold">
          {t("Total")}
          <span className="font-display text-3xl font-extrabold">
            <RollingNumber text={t.taka(total)} />
          </span>
        </p>
      </FormFooter>
    </form>
  );
}
