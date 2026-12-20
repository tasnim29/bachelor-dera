import { sql } from "drizzle-orm";
import { date, index, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const messes = pgTable("messes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const messRole = pgEnum("mess_role", ["manager", "member"]);

/** Who lives where, and when. Rows are never deleted: leaving sets `leftOn`. */
export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messId: uuid("mess_id")
      .notNull()
      .references(() => messes.id),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
    role: messRole("role").notNull().default("member"),
    joinedOn: date("joined_on").notNull(),
    leftOn: date("left_on"),
  },
  (t) => [
    index("memberships_mess_id_idx").on(t.messId),
    uniqueIndex("one_active_mess_per_user").on(t.userId).where(sql`${t.leftOn} is null`),
    uniqueIndex("one_manager_per_mess")
      .on(t.messId)
      .where(sql`${t.role} = 'manager' and ${t.leftOn} is null`),
  ],
);

/** Waiting invitations only. A row is deleted once accepted, declined or cancelled. */
export const invites = pgTable(
  "invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messId: uuid("mess_id")
      .notNull()
      .references(() => messes.id),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("one_invite_per_mess_and_user").on(t.messId, t.userId),
    index("invites_user_id_idx").on(t.userId),
  ],
);
