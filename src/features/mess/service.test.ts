import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { newJoinCode, parseJoinCode, formatJoinCode } from "./join-code";
import { createMess, getMyMess, joinMess } from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });

beforeAll(() => migrate(db, { migrationsFolder: "drizzle" }));
afterAll(() => client.close());
beforeEach(async () => {
  await client.exec('truncate memberships, messes, "user" cascade');
  await db.insert(schema.user).values(
    ["Rahim", "Karim", "Salma"].map((name) => ({
      id: name.toLowerCase(),
      name,
      email: `${name.toLowerCase()}@example.com`,
    })),
  );
});

async function newMess(userId = "rahim") {
  const result = await createMess(db, userId, "Green House");
  if (!result.ok) throw new Error(result.error);
  return (await getMyMess(db, userId))!;
}

describe("createMess", () => {
  it("makes the creator the manager", async () => {
    const mess = await newMess();
    expect(mess).toMatchObject({ name: "Green House", role: "manager" });
    expect(mess.members).toMatchObject([{ name: "Rahim", role: "manager", isYou: true }]);
  });

  it("refuses a second mess and leaves nothing behind", async () => {
    await newMess();
    expect(await createMess(db, "rahim", "Other")).toEqual({ ok: false, error: "already-in-mess" });
    expect(await db.select().from(schema.messes)).toHaveLength(1);
  });

  it("tries another code when one is taken", async () => {
    const taken = (await newMess()).joinCode;
    const codes = [taken, "AAAA2222"];
    const result = await createMess(db, "karim", "Blue House", () => codes.shift()!);
    expect(result.ok).toBe(true);
    expect((await getMyMess(db, "karim"))?.joinCode).toBe("AAAA2222");
  });
});

describe("joinMess", () => {
  it("adds an ordinary member, with the manager listed first", async () => {
    const { joinCode } = await newMess();
    expect((await joinMess(db, "karim", joinCode)).ok).toBe(true);
    const mess = await getMyMess(db, "karim");
    expect(mess?.role).toBe("member");
    expect(mess?.members.map((m) => [m.name, m.role, m.isYou])).toEqual([
      ["Rahim", "manager", false],
      ["Karim", "member", true],
    ]);
  });

  it("rejects an unknown code", async () => {
    expect(await joinMess(db, "karim", "ZZZZ9999")).toEqual({ ok: false, error: "code-not-found" });
  });

  it("lets only one of two simultaneous joins through", async () => {
    const { joinCode } = await newMess();
    const results = await Promise.all([
      joinMess(db, "karim", joinCode),
      joinMess(db, "karim", joinCode),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });

  it("allows joining again after leaving", async () => {
    const { joinCode } = await newMess();
    await joinMess(db, "karim", joinCode);
    await db
      .update(schema.memberships)
      .set({ leftOn: "2026-12-31" })
      .where(eq(schema.memberships.userId, "karim"));
    expect(await getMyMess(db, "karim")).toBeNull();
    expect((await joinMess(db, "karim", joinCode)).ok).toBe(true);
  });
});

it("shows nothing to someone outside the mess, and no emails to anyone", async () => {
  const mess = await newMess();
  expect(await getMyMess(db, "salma")).toBeNull();
  expect(JSON.stringify(mess)).not.toContain("@example.com");
});

describe("join codes", () => {
  it("survive being formatted, lowercased and spaced", () => {
    const code = newJoinCode();
    expect(parseJoinCode(formatJoinCode(code).toLowerCase())).toBe(code);
    expect(parseJoinCode(` ${code.slice(0, 4)} ${code.slice(4)} `)).toBe(code);
  });

  it.each(["", "ABC", "ABCD-234O", "ABCD-23456"])("rejects %j", (input) =>
    expect(parseJoinCode(input)).toBeNull(),
  );
});
