import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import {
  acceptInvite,
  createMess,
  getMyInvites,
  getMyMess,
  inviteByUsername,
  removeInvite,
} from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate invites, memberships, messes, "user" cascade');
  await db.insert(schema.user).values(
    ["Rahim", "Karim", "Salma"].map((name) => ({
      id: `id-${name}`,
      name,
      username: name.toLowerCase(),
      email: `${name.toLowerCase()}@example.com`,
    })),
  );
  // Rahim manages a mess in every test.
  expect((await createMess(db, "id-Rahim", "Green House")).ok).toBe(true);
});

async function inviteKarim() {
  expect(await inviteByUsername(db, "id-Rahim", "karim")).toEqual({ ok: true, name: "Karim" });
  return (await getMyInvites(db, "id-Karim"))[0].id;
}

describe("createMess", () => {
  it("makes the creator the manager", async () => {
    expect(await getMyMess(db, "id-Rahim")).toMatchObject({
      name: "Green House",
      role: "manager",
      members: [{ name: "Rahim", username: "rahim", role: "manager", isYou: true }],
    });
  });

  it("refuses a second mess and leaves nothing behind", async () => {
    expect(await createMess(db, "id-Rahim", "Other")).toEqual({
      ok: false,
      error: "already-in-mess",
    });
    expect(await db.select().from(schema.messes)).toHaveLength(1);
  });

  it("drops the creator's waiting invites", async () => {
    await inviteKarim();
    await createMess(db, "id-Karim", "Blue House");
    expect((await getMyMess(db, "id-Rahim"))?.invited).toEqual([]);
  });
});

describe("inviting", () => {
  it("shows the invite to both sides, without giving access yet", async () => {
    await inviteKarim();
    expect(await getMyInvites(db, "id-Karim")).toMatchObject([
      { messName: "Green House", managerName: "Rahim" },
    ]);
    expect((await getMyMess(db, "id-Rahim"))?.invited).toMatchObject([{ username: "karim" }]);
    expect(await getMyMess(db, "id-Karim")).toBeNull();
  });

  it("explains why someone can't be invited", async () => {
    const invite = (who: string) => inviteByUsername(db, "id-Rahim", who);
    expect(await invite("nobody")).toEqual({ ok: false, error: "user-not-found" });
    expect(await invite("rahim")).toEqual({ ok: false, error: "already-member" });
    await createMess(db, "id-Salma", "Blue House");
    expect(await invite("salma")).toEqual({ ok: false, error: "in-another-mess" });
    await inviteKarim();
    expect(await invite("karim")).toEqual({ ok: false, error: "already-invited" });
  });

  it("is only for the manager", async () => {
    const denied = { ok: false, error: "not-manager" };
    expect(await inviteByUsername(db, "id-Karim", "salma")).toEqual(denied);
    await acceptInvite(db, "id-Karim", await inviteKarim());
    expect(await inviteByUsername(db, "id-Karim", "salma")).toEqual(denied);
  });
});

describe("answering an invite", () => {
  it("accepting makes them an ordinary member, listed after the manager", async () => {
    expect(await acceptInvite(db, "id-Karim", await inviteKarim())).toEqual({ ok: true });
    const mess = await getMyMess(db, "id-Karim");
    expect(mess?.role).toBe("member");
    expect(mess?.members.map((m) => [m.username, m.role, m.isYou])).toEqual([
      ["rahim", "manager", false],
      ["karim", "member", true],
    ]);
    expect(mess?.invited).toEqual([]);
  });

  it("nobody can accept someone else's invite", async () => {
    const id = await inviteKarim();
    expect(await acceptInvite(db, "id-Salma", id)).toEqual({ ok: false, error: "invite-gone" });
    expect(await getMyInvites(db, "id-Karim")).toHaveLength(1);
  });

  it("two taps at once join only once", async () => {
    const id = await inviteKarim();
    const results = await Promise.all([
      acceptInvite(db, "id-Karim", id),
      acceptInvite(db, "id-Karim", id),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await getMyMess(db, "id-Karim"))?.members).toHaveLength(2);
  });

  it("the person or the manager can remove it, but an outsider can't", async () => {
    const first = await inviteKarim();
    await removeInvite(db, "id-Salma", first);
    expect(await getMyInvites(db, "id-Karim")).toHaveLength(1);
    await removeInvite(db, "id-Karim", first);
    expect(await getMyInvites(db, "id-Karim")).toHaveLength(0);
    await removeInvite(db, "id-Rahim", await inviteKarim());
    expect(await getMyInvites(db, "id-Karim")).toHaveLength(0);
  });

  it("allows coming back after leaving", async () => {
    await acceptInvite(db, "id-Karim", await inviteKarim());
    await db
      .update(schema.memberships)
      .set({ leftOn: "2026-12-31" })
      .where(eq(schema.memberships.userId, "id-Karim"));
    expect(await getMyMess(db, "id-Karim")).toBeNull();
    expect(await acceptInvite(db, "id-Karim", await inviteKarim())).toEqual({ ok: true });
  });
});

it("shows nothing to someone outside the mess, and no emails to anyone", async () => {
  expect(await getMyMess(db, "id-Salma")).toBeNull();
  expect(JSON.stringify(await getMyMess(db, "id-Rahim"))).not.toContain("@example.com");
});
