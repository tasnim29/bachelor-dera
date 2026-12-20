// Mess rules, free of any web framework so the mobile app can share them.
import { aliasedTable, and, asc, count, eq, ilike, isNull } from "drizzle-orm";
import { auditLog, joinRequests, memberships, messes, user } from "@/db/schema";
import { brokenUniqueConstraint, type Db } from "@/db/types";
import { dhakaDate } from "@/lib/dhaka-date";
import { startStay } from "./leaving";

export type MessError =
  | "already-in-mess"
  | "already-waiting"
  | "bad-last-day"
  | "hand-over-first"
  | "member-gone"
  | "mess-not-found"
  | "money-after"
  | "not-manager"
  | "request-gone";
type Result = { ok: true } | { ok: false; error: MessError };

const done: Result = { ok: true };
const fail = (error: MessError): Result => ({ ok: false, error });

/** Where the user lives now, or null. Every rule about a mess starts with this check. */
export async function activeMembership(db: Db, userId: string) {
  const [row] = await db
    .select({
      id: memberships.id,
      messId: memberships.messId,
      role: memberships.role,
      joinedOn: memberships.joinedOn,
    })
    .from(memberships)
    .where(and(eq(memberships.userId, userId), isNull(memberships.leftOn)));
  return row ?? null;
}

export async function createMess(db: Db, userId: string, name: string): Promise<Result> {
  try {
    await db.transaction(async (tx) => {
      const [mess] = await tx.insert(messes).values({ name }).returning({ id: messes.id });
      await tx
        .insert(memberships)
        .values({ messId: mess.id, userId, role: "manager", joinedOn: dhakaDate() });
      await tx.delete(joinRequests).where(eq(joinRequests.userId, userId));
    });
    return done;
  } catch (error) {
    if (brokenUniqueConstraint(error) === "one_active_mess_per_user") return fail("already-in-mess");
    throw error;
  }
}

export type MessListing = { id: string; name: string; manager: string; members: number };

export const LIST_LIMIT = 50;

/** Every mess with a manager, by name. This is public to anyone logged in, so keep it minimal. */
export async function listMesses(db: Db, search = ""): Promise<MessListing[]> {
  const everyone = aliasedTable(memberships, "everyone");
  const pattern = `%${search.trim().replace(/[\\%_]/g, "\\$&")}%`;
  return db
    .select({ id: messes.id, name: messes.name, manager: user.username, members: count(everyone.id) })
    .from(messes)
    .innerJoin(
      memberships,
      and(
        eq(memberships.messId, messes.id),
        eq(memberships.role, "manager"),
        isNull(memberships.leftOn),
      ),
    )
    .innerJoin(user, eq(user.id, memberships.userId))
    .innerJoin(everyone, and(eq(everyone.messId, messes.id), isNull(everyone.leftOn)))
    .where(ilike(messes.name, pattern))
    .groupBy(messes.id, user.username)
    .orderBy(asc(messes.name), asc(messes.createdAt))
    .limit(LIST_LIMIT);
}

export async function requestToJoin(db: Db, userId: string, messId: string): Promise<Result> {
  if (await activeMembership(db, userId)) return fail("already-in-mess");
  // A mess everyone has left has no manager to answer.
  const [mess] = await db
    .select({ id: memberships.messId })
    .from(memberships)
    .where(and(eq(memberships.messId, messId), eq(memberships.role, "manager"), isNull(memberships.leftOn)));
  if (!mess) return fail("mess-not-found");

  const added = await db
    .insert(joinRequests)
    .values({ messId, userId })
    .onConflictDoNothing()
    .returning({ id: joinRequests.id });
  return added.length ? done : fail("already-waiting");
}

export async function getMyRequest(db: Db, userId: string) {
  const [request] = await db
    .select({ id: joinRequests.id, messName: messes.name })
    .from(joinRequests)
    .innerJoin(messes, eq(messes.id, joinRequests.messId))
    .where(eq(joinRequests.userId, userId));
  return request ?? null;
}

export async function cancelMyRequest(db: Db, userId: string): Promise<void> {
  await db.delete(joinRequests).where(eq(joinRequests.userId, userId));
}

/** Only the manager of the mess that was asked can answer. */
export async function answerRequest(
  db: Db,
  managerId: string,
  requestId: string,
  accept: boolean,
  today = dhakaDate(),
): Promise<Result> {
  const mine = await activeMembership(db, managerId);
  if (mine?.role !== "manager") return fail("not-manager");
  try {
    return await db.transaction(async (tx) => {
      const [request] = await tx
        .delete(joinRequests)
        .where(and(eq(joinRequests.id, requestId), eq(joinRequests.messId, mine.messId)))
        .returning({ userId: joinRequests.userId });
      if (!request) return fail("request-gone");
      if (accept) await startStay(tx, mine.messId, request.userId, today);
      return done;
    });
  } catch (error) {
    if (brokenUniqueConstraint(error) === "one_active_mess_per_user") return fail("request-gone");
    throw error;
  }
}

/** Makes another member the manager. The current manager becomes an ordinary member. */
export async function handOverManager(
  db: Db,
  managerId: string,
  membershipId: string,
): Promise<Result> {
  const mine = await activeMembership(db, managerId);
  if (mine?.role !== "manager") return fail("not-manager");

  return db.transaction(async (tx) => {
    // Locking everyone in the mess makes two handovers at once wait for each other.
    const people = await tx
      .select({ id: memberships.id, userId: memberships.userId, role: memberships.role })
      .from(memberships)
      .where(and(eq(memberships.messId, mine.messId), isNull(memberships.leftOn)))
      .orderBy(asc(memberships.id))
      .for("update");
    const from = people.find((p) => p.userId === managerId && p.role === "manager");
    const to = people.find((p) => p.id === membershipId && p.userId !== managerId);
    if (!from) return fail("not-manager");
    if (!to) return fail("member-gone");

    // In this order, because the database allows only one manager at any moment.
    await tx.update(memberships).set({ role: "member" }).where(eq(memberships.id, from.id));
    await tx.update(memberships).set({ role: "manager" }).where(eq(memberships.id, to.id));
    await tx.insert(auditLog).values({
      messId: mine.messId,
      actorId: managerId,
      action: "manager.changed",
      before: { managerId },
      after: { managerId: to.userId },
    });
    return done;
  });
}

type Person = { id: string; name: string; username: string; image: string | null };
export type MyMess = {
  id: string;
  name: string;
  role: "manager" | "member";
  members: (Person & { role: "manager" | "member"; joinedOn: string; isYou: boolean })[];
  /** People waiting for an answer. Always empty unless you are the manager. */
  requests: Person[];
};

/** The user's active mess, or null. The only way to read inside a mess, so outsiders never can. */
export async function getMyMess(db: Db, userId: string): Promise<MyMess | null> {
  const [mine] = await db
    .select({ id: messes.id, name: messes.name, role: memberships.role })
    .from(memberships)
    .innerJoin(messes, eq(messes.id, memberships.messId))
    .where(and(eq(memberships.userId, userId), isNull(memberships.leftOn)));
  if (!mine) return null;

  const [members, requests] = await Promise.all([
    db
      .select({
        id: memberships.id,
        name: user.name,
        username: user.username,
        image: user.image,
        role: memberships.role,
        joinedOn: memberships.joinedOn,
        userId: memberships.userId,
      })
      .from(memberships)
      .innerJoin(user, eq(user.id, memberships.userId))
      .where(and(eq(memberships.messId, mine.id), isNull(memberships.leftOn)))
      .orderBy(asc(memberships.role), asc(memberships.joinedOn), asc(user.name)),
    mine.role === "manager"
      ? db
          .select({ id: joinRequests.id, name: user.name, username: user.username, image: user.image })
          .from(joinRequests)
          .innerJoin(user, eq(user.id, joinRequests.userId))
          .where(eq(joinRequests.messId, mine.id))
          .orderBy(asc(joinRequests.createdAt))
      : [],
  ]);

  return {
    ...mine,
    members: members.map(({ userId: id, ...member }) => ({ ...member, isYou: id === userId })),
    requests,
  };
}
