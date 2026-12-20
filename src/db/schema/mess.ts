import { sql } from "drizzle-orm";
import { boolean, date, index, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const messes = pgTable("messes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** Whether members put money in before it is spent. Many houses settle at the end of the month instead. */
  usesDeposits: boolean("uses_deposits").notNull().default(false),
  /** Whether rent and shared bills are part of the hisab. When off, it is about meals only. */
  usesBills: boolean("uses_bills").notNull().default(false),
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

/** People waiting for a manager's answer. A row is deleted once it is answered or cancelled. */
export const joinRequests = pgTable(
  "join_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messId: uuid("mess_id")
      .notNull()
      .references(() => messes.id),
    // Unique: a person can wait for one mess at a time.
    userId: text("user_id")
      .notNull()
      .unique("one_join_request_per_user")
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("join_requests_mess_id_idx").on(t.messId)],
);

/** Who changed what. Rows are only ever added. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messId: uuid("mess_id")
      .notNull()
      .references(() => messes.id),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id),
    action: text("action").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_mess_id_created_at_idx").on(t.messId, t.createdAt)],
);
