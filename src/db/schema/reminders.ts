import { boolean, date, index, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

/** Phones and computers where someone turned reminders on. The address and keys come from the browser. */
export const pushDevices = pgTable(
  "push_devices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    /** The language reminders are written in. */
    lang: text("lang", { enum: ["en", "bn"] }).notNull().default("en"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("push_devices_user_id_idx").on(t.userId)],
);

/** Which reminders a person wants. No row means all of them. */
export const reminderSettings = pgTable("reminder_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  meals: boolean("meals").notNull().default(true),
  bazar: boolean("bazar").notNull().default(true),
});

export const reminderKind = pgEnum("reminder_kind", ["bazar-today", "bazar-tomorrow", "lunch", "dinner"]);

/** Reminders already sent, so nobody gets the same one twice. Old rows are cleared. */
export const remindersSent = pgTable(
  "reminders_sent",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: reminderKind("kind").notNull(),
    /** The day it was sent. */
    date: date("date").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind, t.date] })],
);
