import { eq } from "drizzle-orm";
import { profileImages, user } from "@/db/schema";
import type { Db } from "@/db/types";
import { imageType, MAX_UPLOAD_BYTES, type Character } from "./picture";

export async function saveUpload(
  db: Db,
  userId: string,
  bytes: Uint8Array,
): Promise<{ ok: true } | { ok: false; error: "too-big" | "not-an-image" }> {
  if (bytes.length > MAX_UPLOAD_BYTES) return { ok: false, error: "too-big" };
  const mimeType = imageType(bytes);
  if (!mimeType) return { ok: false, error: "not-an-image" };

  await db.transaction(async (tx) => {
    const id = crypto.randomUUID();
    const row = { id, mimeType, bytes, createdAt: new Date() };
    await tx
      .insert(profileImages)
      .values({ ...row, userId })
      .onConflictDoUpdate({ target: profileImages.userId, set: row });
    await tx.update(user).set({ image: `upload:${id}` }).where(eq(user.id, userId));
  });
  return { ok: true };
}

/** Switches to a drawn character, or to the plain letter with null. Forgets any upload. */
export async function chooseCharacter(db: Db, userId: string, name: Character | null) {
  await db.transaction(async (tx) => {
    await tx.delete(profileImages).where(eq(profileImages.userId, userId));
    await tx
      .update(user)
      .set({ image: name && `character:${name}` })
      .where(eq(user.id, userId));
  });
}

export async function getUpload(db: Db, id: string) {
  const [image] = await db
    .select({ mimeType: profileImages.mimeType, bytes: profileImages.bytes })
    .from(profileImages)
    .where(eq(profileImages.id, id));
  return image ?? null;
}
