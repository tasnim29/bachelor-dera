import { sql } from "drizzle-orm";
import { check, date, index, integer, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { memberships, messes } from "./mess";

export const bazarCategory = pgEnum("bazar_category", [
  "rice",
  "vegetables",
  "fish",
  "chicken",
  "beef",
  "eggs",
  "dal",
  "oil",
  "spices",
  "other",
  "store",
]);
export const paidFrom = pgEnum("paid_from", ["mess", "shopper"]);
export const billKind = pgEnum("bill_kind", ["rent", "wifi", "gas", "electricity", "cook", "other"]);

/** Columns every money entry has. A function, so that no two tables share a column object. */
const entry = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  messId: uuid("mess_id")
    .notNull()
    .references(() => messes.id),
  date: date("date").notNull(),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One shopping trip. When the shopper paid, its total comes off what they owe. */
export const bazarTrips = pgTable(
  "bazar_trips",
  {
    ...entry(),
    shopperId: uuid("shopper_id")
      .notNull()
      .references(() => memberships.id),
    paidFrom: paidFrom("paid_from").notNull().default("mess"),
  },
  (t) => [index("bazar_trips_mess_id_date_idx").on(t.messId, t.date)],
);

export const bazarItems = pgTable(
  "bazar_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => bazarTrips.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    category: bazarCategory("category").notNull(),
    name: text("name"),
    amountPaisa: integer("amount_paisa").notNull(),
    /** Thousandths of the category's unit, so 2.5 kg is 2500. Optional. */
    quantityMilli: integer("quantity_milli"),
  },
  (t) => [
    index("bazar_items_trip_id_idx").on(t.tripId),
    check("bazar_amount_positive", sql`${t.amountPaisa} > 0`),
    check("bazar_quantity_positive", sql`${t.quantityMilli} > 0`),
  ],
);

/** Whose turn it is to do the bazar, one person a day. */
export const bazarDuties = pgTable(
  "bazar_duties",
  {
    messId: uuid("mess_id")
      .notNull()
      .references(() => messes.id),
    date: date("date").notNull(),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id),
  },
  (t) => [primaryKey({ columns: [t.messId, t.date] })],
);

/** Money a member handed over. Bazar paid from their own pocket is not repeated here. */
export const deposits = pgTable(
  "deposits",
  {
    ...entry(),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id),
    amountPaisa: integer("amount_paisa").notNull(),
  },
  (t) => [
    index("deposits_mess_id_date_idx").on(t.messId, t.date),
    check("deposit_positive", sql`${t.amountPaisa} > 0`),
  ],
);

/** Wi-Fi, electricity and so on. These never affect the meal rate. */
export const bills = pgTable(
  "bills",
  {
    ...entry(),
    kind: billKind("kind").notNull(),
    name: text("name"),
    amountPaisa: integer("amount_paisa").notNull(),
    /** Who paid it for everyone. Null when no member has. */
    paidBy: uuid("paid_by").references(() => memberships.id),
  },
  (t) => [
    index("bills_mess_id_date_idx").on(t.messId, t.date),
    check("bill_positive", sql`${t.amountPaisa} > 0`),
  ],
);

/** Who pays how much of a bill. The shares always add up to the bill. */
export const billShares = pgTable(
  "bill_shares",
  {
    billId: uuid("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id),
    amountPaisa: integer("amount_paisa").notNull(),
  },
  (t) => [primaryKey({ columns: [t.billId, t.membershipId] })],
);

/**
 * A bill that is the same every month, such as Wi-Fi, from one month on until a later row changes it.
 * Zero means it stopped. It counts in every month that has no bill of its own for the same thing.
 */
export const fixedBills = pgTable(
  "fixed_bills",
  {
    messId: uuid("mess_id")
      .notNull()
      .references(() => messes.id),
    kind: billKind("kind").notNull(),
    /** Only for the kind "other". */
    name: text("name").notNull().default(""),
    /** The first day of the month it starts in. */
    fromMonth: date("from_month").notNull(),
    amountPaisa: integer("amount_paisa").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.messId, t.kind, t.name, t.fromMonth] }),
    check("fixed_bill_not_negative", sql`${t.amountPaisa} >= 0`),
  ],
);

/** A person's rent from one month on, until a later row changes it. */
export const rents = pgTable(
  "rents",
  {
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id),
    /** The first day of the month it starts in. */
    fromMonth: date("from_month").notNull(),
    amountPaisa: integer("amount_paisa").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.membershipId, t.fromMonth] }),
    check("rent_not_negative", sql`${t.amountPaisa} >= 0`),
  ],
);
