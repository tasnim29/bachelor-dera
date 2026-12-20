// Mess rules, free of any web framework so the mobile app can share them.
import { and, asc, eq, isNull } from "drizzle-orm";
import { memberships, messes, user } from "@/db/schema";
import { brokenUniqueConstraint, type Db } from "@/db/types";
import { dhakaDate } from "@/lib/dhaka-date";
import { newJoinCode } from "./join-code";

export type MessError = "already-in-mess" | "code-not-found";
export type MessResult = { ok: true; messId: string } | { ok: false; error: MessError };

export async function createMess(
  db: Db,
  userId: string,
  name: string,
  makeCode: () => string = newJoinCode,
): Promise<MessResult> {
  for (let attempt = 1; ; attempt++) {
    try {
      const messId = await db.transaction(async (tx) => {
        const [mess] = await tx
          .insert(messes)
          .values({ name, joinCode: makeCode() })
          .returning({ id: messes.id });
        await tx
          .insert(memberships)
          .values({ messId: mess.id, userId, role: "manager", joinedOn: dhakaDate() });
        return mess.id;
      });
      return { ok: true, messId };
    } catch (error) {
      const broken = brokenUniqueConstraint(error);
      if (broken === "one_active_mess_per_user") return { ok: false, error: "already-in-mess" };
      if (broken === "messes_join_code_key" && attempt < 5) continue;
      throw error;
    }
  }
}

export async function joinMess(db: Db, userId: string, joinCode: string): Promise<MessResult> {
  const [mess] = await db
    .select({ id: messes.id })
    .from(messes)
    .where(eq(messes.joinCode, joinCode));
  if (!mess) return { ok: false, error: "code-not-found" };

  try {
    await db.insert(memberships).values({ messId: mess.id, userId, joinedOn: dhakaDate() });
    return { ok: true, messId: mess.id };
  } catch (error) {
    if (brokenUniqueConstraint(error) === "one_active_mess_per_user") {
      return { ok: false, error: "already-in-mess" };
    }
    throw error;
  }
}

export type MyMess = {
  id: string;
  name: string;
  joinCode: string;
  role: "manager" | "member";
  members: { id: string; name: string; role: "manager" | "member"; isYou: boolean }[];
};

/** The user's active mess, or null. The only way to read a mess, so outsiders never can. */
export async function getMyMess(db: Db, userId: string): Promise<MyMess | null> {
  const [mine] = await db
    .select({
      id: messes.id,
      name: messes.name,
      joinCode: messes.joinCode,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(messes, eq(messes.id, memberships.messId))
    .where(and(eq(memberships.userId, userId), isNull(memberships.leftOn)));
  if (!mine) return null;

  const rows = await db
    .select({
      id: memberships.id,
      name: user.name,
      role: memberships.role,
      userId: memberships.userId,
    })
    .from(memberships)
    .innerJoin(user, eq(user.id, memberships.userId))
    .where(and(eq(memberships.messId, mine.id), isNull(memberships.leftOn)))
    .orderBy(asc(memberships.role), asc(memberships.joinedOn), asc(user.name));

  return {
    ...mine,
    members: rows.map(({ userId: id, ...member }) => ({ ...member, isYou: id === userId })),
  };
}
