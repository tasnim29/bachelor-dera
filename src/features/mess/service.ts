// Mess rules, free of any web framework so the mobile app can share them.
import { and, asc, eq, isNull } from "drizzle-orm";
import { invites, memberships, messes, user } from "@/db/schema";
import { brokenUniqueConstraint, type Db } from "@/db/types";
import { dhakaDate } from "@/lib/dhaka-date";

export type MessError =
  | "already-in-mess"
  | "not-manager"
  | "user-not-found"
  | "already-member"
  | "in-another-mess"
  | "already-invited"
  | "invite-gone";
type Failed = { ok: false; error: MessError };

const fail = (error: MessError): Failed => ({ ok: false, error });

async function activeMembership(db: Db, userId: string) {
  const [row] = await db
    .select({ messId: memberships.messId, role: memberships.role })
    .from(memberships)
    .where(and(eq(memberships.userId, userId), isNull(memberships.leftOn)));
  return row ?? null;
}

export async function createMess(
  db: Db,
  userId: string,
  name: string,
): Promise<{ ok: true; messId: string } | Failed> {
  try {
    const messId = await db.transaction(async (tx) => {
      const [mess] = await tx.insert(messes).values({ name }).returning({ id: messes.id });
      await tx
        .insert(memberships)
        .values({ messId: mess.id, userId, role: "manager", joinedOn: dhakaDate() });
      await tx.delete(invites).where(eq(invites.userId, userId));
      return mess.id;
    });
    return { ok: true, messId };
  } catch (error) {
    if (brokenUniqueConstraint(error) === "one_active_mess_per_user") return fail("already-in-mess");
    throw error;
  }
}

/** Only the manager can invite. `username` must already be normalised. */
export async function inviteByUsername(
  db: Db,
  managerId: string,
  username: string,
): Promise<{ ok: true; name: string } | Failed> {
  const mine = await activeMembership(db, managerId);
  if (mine?.role !== "manager") return fail("not-manager");

  const [person] = await db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(eq(user.username, username));
  if (!person) return fail("user-not-found");

  const theirs = await activeMembership(db, person.id);
  if (theirs) return fail(theirs.messId === mine.messId ? "already-member" : "in-another-mess");

  const added = await db
    .insert(invites)
    .values({ messId: mine.messId, userId: person.id })
    .onConflictDoNothing()
    .returning({ id: invites.id });
  return added.length ? { ok: true, name: person.name } : fail("already-invited");
}

export async function acceptInvite(
  db: Db,
  userId: string,
  inviteId: string,
): Promise<{ ok: true } | Failed> {
  try {
    return await db.transaction(async (tx) => {
      const [invite] = await tx
        .delete(invites)
        .where(and(eq(invites.id, inviteId), eq(invites.userId, userId)))
        .returning({ messId: invites.messId });
      if (!invite) return fail("invite-gone");
      await tx.insert(memberships).values({ messId: invite.messId, userId, joinedOn: dhakaDate() });
      await tx.delete(invites).where(eq(invites.userId, userId));
      return { ok: true as const };
    });
  } catch (error) {
    if (brokenUniqueConstraint(error) === "one_active_mess_per_user") return fail("already-in-mess");
    throw error;
  }
}

/** The invited person declines, or the mess's manager cancels. Anyone else changes nothing. */
export async function removeInvite(db: Db, userId: string, inviteId: string): Promise<void> {
  const [invite] = await db.select().from(invites).where(eq(invites.id, inviteId));
  if (!invite) return;
  if (invite.userId !== userId) {
    const mine = await activeMembership(db, userId);
    if (mine?.role !== "manager" || mine.messId !== invite.messId) return;
  }
  await db.delete(invites).where(eq(invites.id, inviteId));
}

export type MyInvite = { id: string; messName: string; managerName: string };

export async function getMyInvites(db: Db, userId: string): Promise<MyInvite[]> {
  return db
    .select({ id: invites.id, messName: messes.name, managerName: user.name })
    .from(invites)
    .innerJoin(messes, eq(messes.id, invites.messId))
    .innerJoin(
      memberships,
      and(
        eq(memberships.messId, messes.id),
        eq(memberships.role, "manager"),
        isNull(memberships.leftOn),
      ),
    )
    .innerJoin(user, eq(user.id, memberships.userId))
    .where(eq(invites.userId, userId))
    .orderBy(asc(invites.createdAt));
}

type Person = { id: string; name: string; username: string };
export type MyMess = {
  id: string;
  name: string;
  role: "manager" | "member";
  members: (Person & { role: "manager" | "member"; isYou: boolean })[];
  invited: Person[];
};

/** The user's active mess, or null. The only way to read a mess, so outsiders never can. */
export async function getMyMess(db: Db, userId: string): Promise<MyMess | null> {
  const [mine] = await db
    .select({ id: messes.id, name: messes.name, role: memberships.role })
    .from(memberships)
    .innerJoin(messes, eq(messes.id, memberships.messId))
    .where(and(eq(memberships.userId, userId), isNull(memberships.leftOn)));
  if (!mine) return null;

  const [members, invited] = await Promise.all([
    db
      .select({
        id: memberships.id,
        name: user.name,
        username: user.username,
        role: memberships.role,
        userId: memberships.userId,
      })
      .from(memberships)
      .innerJoin(user, eq(user.id, memberships.userId))
      .where(and(eq(memberships.messId, mine.id), isNull(memberships.leftOn)))
      .orderBy(asc(memberships.role), asc(memberships.joinedOn), asc(user.name)),
    db
      .select({ id: invites.id, name: user.name, username: user.username })
      .from(invites)
      .innerJoin(user, eq(user.id, invites.userId))
      .where(eq(invites.messId, mine.id))
      .orderBy(asc(invites.createdAt)),
  ]);

  return {
    ...mine,
    members: members.map(({ userId: id, ...member }) => ({ ...member, isYou: id === userId })),
    invited,
  };
}
