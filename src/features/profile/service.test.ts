import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, it } from "vitest";
import * as schema from "@/db/schema";
import { imageType, MAX_UPLOAD_BYTES, parsePicture } from "./picture";
import { chooseCharacter, getUpload, saveUpload } from "./service";

const client = new PGlite();
const db = drizzle(client, { schema });
const gif = new TextEncoder().encode("GIF89a and the rest of the picture");

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "drizzle" });
  await db
    .insert(schema.user)
    .values({ id: "u1", name: "Karim", username: "karim", email: "karim@example.com" });
});
afterAll(() => client.close());

async function picture() {
  const [row] = await db.select().from(schema.user).where(eq(schema.user.id, "u1"));
  return parsePicture(row.image);
}

it("keeps an uploaded GIF exactly, and only the newest one", async () => {
  expect(await saveUpload(db, "u1", gif)).toEqual({ ok: true });
  const first = await picture();
  await saveUpload(db, "u1", gif);
  const second = await picture();
  if (first?.kind !== "upload" || second?.kind !== "upload") throw new Error("not an upload");
  expect(second.id).not.toBe(first.id);
  expect(await getUpload(db, first.id)).toBeNull();
  const saved = await getUpload(db, second.id);
  expect(saved?.mimeType).toBe("image/gif");
  expect(new Uint8Array(saved!.bytes)).toEqual(gif);
});

it("switching to a character forgets the upload", async () => {
  await saveUpload(db, "u1", gif);
  await chooseCharacter(db, "u1", "egg");
  expect(await picture()).toEqual({ kind: "character", name: "egg" });
  expect(await db.select().from(schema.profileImages)).toHaveLength(0);
  await chooseCharacter(db, "u1", null);
  expect(await picture()).toBeNull();
});

it("refuses big files and files that only pretend to be images", async () => {
  const big = new Uint8Array(MAX_UPLOAD_BYTES + 1);
  big.set(gif);
  expect(await saveUpload(db, "u1", big)).toEqual({ ok: false, error: "too-big" });
  const svg = new TextEncoder().encode("<svg onload=alert(1)>");
  expect(await saveUpload(db, "u1", svg)).toEqual({ ok: false, error: "not-an-image" });
});

it("recognises image types and ignores unknown picture values", () => {
  expect(imageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  expect(imageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]))).toBe("image/png");
  expect(imageType(new TextEncoder().encode("RIFF1234WEBP"))).toBe("image/webp");
  for (const bad of [null, "", "https://evil.example/x.gif", "character:boss", "upload:../x"]) {
    expect(parsePicture(bad)).toBeNull();
  }
});
