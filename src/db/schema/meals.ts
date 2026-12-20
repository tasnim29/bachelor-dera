import { sql } from "drizzle-orm";
import { boolean, check, date, pgTable, smallint, unique, uuid } from "drizzle-orm/pg-core";
import { memberships } from "./mess";

/** Only days someone changed. A day without a row means lunch and dinner, with no guests. */
export const meals = pgTable(
  "meals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id),
    date: date("date").notNull(),
    lunch: boolean("lunch").notNull().default(true),
    dinner: boolean("dinner").notNull().default(true),
    guestLunch: smallint("guest_lunch").notNull().default(0),
    guestDinner: smallint("guest_dinner").notNull().default(0),
  },
  (t) => [
    unique("one_meal_row_per_day").on(t.membershipId, t.date),
    check("guests_in_range", sql`${t.guestLunch} between 0 and 20 and ${t.guestDinner} between 0 and 20`),
  ],
);
