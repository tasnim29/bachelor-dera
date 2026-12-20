// Names and sums for money. Pure, and shared by the server and the screens.
import { latinDigits } from "@/lib/money";

export const CATEGORIES = {
  /** One total for everything taken from a shop on credit. */
  store: { label: "Store bill", unit: null },
  rice: { label: "Rice", unit: "kg" },
  vegetables: { label: "Vegetables", unit: "kg" },
  fish: { label: "Fish", unit: "kg" },
  chicken: { label: "Chicken", unit: "kg" },
  beef: { label: "Beef and mutton", unit: "kg" },
  eggs: { label: "Eggs", unit: "pcs" },
  dal: { label: "Dal", unit: "kg" },
  oil: { label: "Oil", unit: "litre" },
  spices: { label: "Spices", unit: null },
  other: { label: "Other", unit: null },
} as const;
export type Category = keyof typeof CATEGORIES;
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as [Category, ...Category[]];

export const BILLS = {
  rent: "Rent",
  wifi: "Wi-Fi",
  gas: "Gas",
  electricity: "Electricity",
  cook: "Cook's salary",
  other: "Other",
} as const;
export type BillKind = keyof typeof BILLS;
export const BILL_KEYS = Object.keys(BILLS) as [BillKind, ...BillKind[]];

export const MAX_LINES = 30;
export const MAX_NAME = 40;
/** 10 lakh taka, far above any real entry, so slipped zeros are caught. */
export const MAX_PAISA = 100_000_000;

/** Reads "2.5" as 2500 thousandths. Returns null if it isn't a sensible quantity. */
export function parseQuantity(input: string): number | null {
  const value = latinDigits(input).trim();
  if (!/^\d{1,4}(\.\d{1,3})?$/.test(value)) return null;
  const [whole, part = ""] = value.split(".");
  return Number(whole) * 1000 + Number(part.padEnd(3, "0")) || null;
}

/** Splits an amount into equal whole-paisa shares that add up to it. Earlier shares take the leftovers. */
export function splitEvenly(paisa: number, people: number): number[] {
  const share = Math.floor(paisa / people);
  const extra = paisa - share * people;
  return Array.from({ length: people }, (_, i) => share + (i < extra ? 1 : 0));
}

/** Bazar divided by meals, to the nearest paisa. Null until there are meals to share it. */
export function mealRate(bazarPaisa: number, meals: number): number | null {
  return meals > 0 ? Math.round(bazarPaisa / meals) : null;
}
