import { customType, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

const bytea = customType<{ data: Uint8Array }>({ dataType: () => "bytea" });

/** An uploaded profile picture. A new upload replaces the row, so its id also changes. */
export const profileImages = pgTable("profile_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .unique("one_profile_image_per_user")
    .references(() => user.id, { onDelete: "cascade" }),
  mimeType: text("mime_type").notNull(),
  bytes: bytea("bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
