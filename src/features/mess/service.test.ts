import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import {
  answerRequest,
  cancelMyRequest,
  createMess,
  getMyMess,
  getMyRequest,
  handOverManager,
  listMesses,
  requestToJoin,
} from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });
const ok = { ok: true };
const no = (error: string) => ({ ok: false, error });
let greenHouse: string;

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate audit_log, join_requests, memberships, messes, "user" cascade');
  await db.insert(schema.user).values(
    ["Rahim", "Karim", "Salma"].map((name) => ({
      id: `id-${name}`,
      name,
      username: name.toLowerCase(),
      email: `${name.toLowerCase()}@example.com`,
    })),
  );
  // Rahim manages Green House in every test.
  await createMess(db, "id-Rahim", "Green House");
  greenHouse = (await getMyMess(db, "id-Rahim"))!.id;
});

/** Karim asks to join, and the request id as the manager sees it comes back. */
async function karimAsks() {
  expect(await requestToJoin(db, "id-Karim", greenHouse)).toEqual(ok);
  return (await getMyMess(db, "id-Rahim"))!.requests[0].id;
}

describe("createMess", () => {
  it("makes the creator the manager", async () => {
    expect(await getMyMess(db, "id-Rahim")).toMatchObject({
      name: "Green House",
      role: "manager",
      members: [{ username: "rahim", role: "manager", isYou: true }],
    });
  });

  it("refuses a second mess and leaves nothing behind", async () => {
    expect(await createMess(db, "id-Rahim", "Other")).toEqual(no("already-in-mess"));
    expect(await db.select().from(schema.messes)).toHaveLength(1);
  });

  it("drops the creator's waiting request", async () => {
    await karimAsks();
    await createMess(db, "id-Karim", "Blue House");
    expect((await getMyMess(db, "id-Rahim"))?.requests).toEqual([]);
  });
});

describe("listMesses", () => {
  it("lists messes by name with their manager and size, and nothing private", async () => {
    await createMess(db, "id-Salma", "Blue House");
    await answerRequest(db, "id-Rahim", await karimAsks(), true);
    const list = await listMesses(db);
    expect(list.map(({ name, manager, members }) => [name, manager, members])).toEqual([
      ["Blue House", "salma", 1],
      ["Green House", "rahim", 2],
    ]);
    expect(Object.keys(list[0]).sort()).toEqual(["id", "manager", "members", "name"]);
  });

  it("searches part of a name, treating % and _ as ordinary letters", async () => {
    await createMess(db, "id-Salma", "100% Bachelor");
    const names = async (q: string) => (await listMesses(db, q)).map((m) => m.name);
    expect(await names(" green ")).toEqual(["Green House"]);
    expect(await names("%")).toEqual(["100% Bachelor"]);
    expect(await names("_")).toEqual([]);
  });
});

describe("asking to join", () => {
  it("tells the manager, without giving access yet", async () => {
    await karimAsks();
    expect((await getMyMess(db, "id-Rahim"))?.requests).toMatchObject([{ username: "karim" }]);
    expect(await getMyRequest(db, "id-Karim")).toMatchObject({ messName: "Green House" });
    expect(await getMyMess(db, "id-Karim")).toBeNull();
  });

  it("allows one waiting request at a time, until it is cancelled", async () => {
    await createMess(db, "id-Salma", "Blue House");
    const blueHouse = (await getMyMess(db, "id-Salma"))!.id;
    await karimAsks();
    expect(await requestToJoin(db, "id-Karim", blueHouse)).toEqual(no("already-waiting"));
    await cancelMyRequest(db, "id-Karim");
    expect(await requestToJoin(db, "id-Karim", blueHouse)).toEqual(ok);
  });

  it("is refused for someone already in a mess, or a mess that doesn't exist", async () => {
    expect(await requestToJoin(db, "id-Rahim", greenHouse)).toEqual(no("already-in-mess"));
    const missing = "00000000-0000-4000-8000-000000000000";
    expect(await requestToJoin(db, "id-Karim", missing)).toEqual(no("mess-not-found"));
  });
});

describe("answering", () => {
  it("accepting makes them an ordinary member, listed after the manager", async () => {
    expect(await answerRequest(db, "id-Rahim", await karimAsks(), true)).toEqual(ok);
    const mess = await getMyMess(db, "id-Karim");
    expect(mess?.members.map((m) => [m.username, m.role, m.isYou])).toEqual([
      ["rahim", "manager", false],
      ["karim", "member", true],
    ]);
    expect(await getMyRequest(db, "id-Karim")).toBeNull();
  });

  it("declining removes the request and lets them ask again", async () => {
    expect(await answerRequest(db, "id-Rahim", await karimAsks(), false)).toEqual(ok);
    expect(await getMyMess(db, "id-Karim")).toBeNull();
    await karimAsks();
  });

  it("is only for the manager of that mess", async () => {
    await createMess(db, "id-Salma", "Blue House");
    const id = await karimAsks();
    expect(await answerRequest(db, "id-Karim", id, true)).toEqual(no("not-manager"));
    expect(await answerRequest(db, "id-Salma", id, true)).toEqual(no("request-gone"));
    expect(await getMyMess(db, "id-Karim")).toBeNull();
  });

  it("members don't see who is waiting", async () => {
    await answerRequest(db, "id-Rahim", await karimAsks(), true);
    await requestToJoin(db, "id-Salma", greenHouse);
    expect((await getMyMess(db, "id-Karim"))?.requests).toEqual([]);
    expect((await getMyMess(db, "id-Rahim"))?.requests).toHaveLength(1);
  });

  it("two taps at once add them only once", async () => {
    const id = await karimAsks();
    const results = await Promise.all([
      answerRequest(db, "id-Rahim", id, true),
      answerRequest(db, "id-Rahim", id, true),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await getMyMess(db, "id-Rahim"))?.members).toHaveLength(2);
  });

  it("allows coming back after leaving", async () => {
    await answerRequest(db, "id-Rahim", await karimAsks(), true);
    await db
      .update(schema.memberships)
      .set({ leftOn: "2026-12-31" })
      .where(eq(schema.memberships.userId, "id-Karim"));
    expect(await answerRequest(db, "id-Rahim", await karimAsks(), true)).toEqual(ok);
  });
});

describe("handing over the manager role", () => {
  const roles = async () =>
    (await getMyMess(db, "id-Karim"))!.members.map((m) => [m.username, m.role]);
  async function karimJoins() {
    await answerRequest(db, "id-Rahim", await karimAsks(), true);
    const { members } = (await getMyMess(db, "id-Rahim"))!;
    return { rahim: members[0].id, karim: members[1].id };
  }

  it("swaps the two roles and records who did it", async () => {
    const { karim } = await karimJoins();
    expect(await handOverManager(db, "id-Rahim", karim)).toEqual(ok);
    expect(await roles()).toEqual([["karim", "manager"], ["rahim", "member"]]);
    expect(await db.select().from(schema.auditLog)).toMatchObject([
      {
        actorId: "id-Rahim",
        action: "manager.changed",
        before: { managerId: "id-Rahim" },
        after: { managerId: "id-Karim" },
      },
    ]);
    // Rahim can't take it back alone.
    expect(await handOverManager(db, "id-Rahim", karim)).toEqual(no("not-manager"));
  });

  it("is only for the manager, and only to someone else in the same mess", async () => {
    const { rahim, karim } = await karimJoins();
    await createMess(db, "id-Salma", "Blue House");
    const salma = (await getMyMess(db, "id-Salma"))!.members[0].id;
    expect(await handOverManager(db, "id-Karim", karim)).toEqual(no("not-manager"));
    expect(await handOverManager(db, "id-Rahim", salma)).toEqual(no("member-gone"));
    expect(await handOverManager(db, "id-Rahim", rahim)).toEqual(no("member-gone"));
    expect(await roles()).toEqual([["rahim", "manager"], ["karim", "member"]]);
  });

  it("refuses someone who has left", async () => {
    const { karim } = await karimJoins();
    await db
      .update(schema.memberships)
      .set({ leftOn: "2026-12-31" })
      .where(eq(schema.memberships.id, karim));
    expect(await handOverManager(db, "id-Rahim", karim)).toEqual(no("member-gone"));
    expect((await getMyMess(db, "id-Rahim"))?.role).toBe("manager");
  });
});

it("shows nothing to someone outside the mess, and no emails to anyone", async () => {
  expect(await getMyMess(db, "id-Salma")).toBeNull();
  const visible = [await getMyMess(db, "id-Rahim"), await listMesses(db)];
  expect(JSON.stringify(visible)).not.toContain("@example.com");
});
