"use server";

import { refresh } from "next/cache";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { getActionT } from "@/lib/i18n/action";
import { isCharacter } from "./picture";
import { chooseCharacter, saveUpload } from "./service";

export async function chooseCharacterAction(form: FormData): Promise<void> {
  const user = await requireUser();
  const name = form.get("character");
  if (name !== "none" && !isCharacter(name)) return;
  await chooseCharacter(db, user.id, name === "none" ? null : name);
  refresh();
}

/** Returns an error message, or null when the picture was saved. */
export async function uploadPictureAction(form: FormData): Promise<string | null> {
  const user = await requireUser();
  const t = await getActionT();
  const file = form.get("picture");
  if (!(file instanceof File)) return t("Choose a picture first.");
  const result = await saveUpload(db, user.id, new Uint8Array(await file.arrayBuffer()));
  if (!result.ok) {
    return t(
      result.error === "too-big"
        ? "That picture is too big. The limit is 2 MB."
        : "That file isn't a picture. Use a GIF, JPG, PNG or WebP.",
    );
  }
  refresh();
  return null;
}
