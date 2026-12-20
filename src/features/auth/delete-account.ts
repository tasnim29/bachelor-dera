// Deleting an account. Free of any web framework so the mobile app can share it.
import { eq } from "drizzle-orm";
import {
  account,
  joinRequests,
  memberships,
  profileImages,
  pushDevices,
  remindersSent,
  reminderSettings,
  session,
  user,
  verification,
} from "@/db/schema";
import type { Db } from "@/db/types";

/**
 * Deletes a person's login, email, username, picture and devices. They have to leave their mess first.
 * If they ever lived in one, their name stays in its old months, because the hisab of the others depends on it.
 */
export async function deleteAccount(db: Db, userId: string): Promise<"deleted" | "in-mess" | "not-found"> {
  return db.transaction(async (tx) => {
    // Nobody can be let into a mess while this row is locked.
    const [person] = await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
    if (!person) return "not-found";
    const stays = await tx
      .select({ leftOn: memberships.leftOn })
      .from(memberships)
      .where(eq(memberships.userId, userId));
    if (stays.some((stay) => !stay.leftOn)) return "in-mess";

    // Links from emails point at the person by this value.
    await tx.delete(verification).where(eq(verification.value, userId));
    for (const table of [session, account, pushDevices, reminderSettings, remindersSent, profileImages, joinRequests]) {
      await tx.delete(table).where(eq(table.userId, userId));
    }
    if (!stays.length) {
      await tx.delete(user).where(eq(user.id, userId));
      return "deleted";
    }
    const code = crypto.randomUUID().replaceAll("-", "");
    await tx
      .update(user)
      .set({
        email: `${code}@deleted.invalid`,
        emailVerified: false,
        username: `gone_${code.slice(0, 15)}`,
        displayUsername: null,
        image: null,
      })
      .where(eq(user.id, userId));
    return "deleted";
  });
}
