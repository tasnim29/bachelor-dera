"use client";

import { useRef, useState, useTransition } from "react";
import { button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { useT } from "@/lib/i18n/client";
import { chooseCharacterAction, uploadPictureAction } from "./actions";
import { CharacterArt, characterLabel } from "./characters";
import { CHARACTERS, MAX_UPLOAD_BYTES, type Picture } from "./picture";
import { shrinkPhoto } from "./shrink";

export function PicturePicker({ picture }: { picture: Picture }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const chosen = picture?.kind === "character" ? picture.name : null;

  function choose(name: string) {
    setError(null);
    startTransition(async () => {
      const form = new FormData();
      form.set("character", name);
      try {
        await chooseCharacterAction(form);
      } catch {
        setError(t("Couldn't change it. Try again in a moment."));
      }
    });
  }

  function upload(file: File) {
    setError(null);
    startTransition(async () => {
      let small: Blob;
      try {
        small = await shrinkPhoto(file);
      } catch {
        return setError(t("Couldn't open that file. Use a GIF, JPG, PNG or WebP."));
      }
      if (small.size > MAX_UPLOAD_BYTES) {
        return setError(t("That GIF is too big. Choose one under 2 MB."));
      }
      const form = new FormData();
      form.set("picture", small, "picture");
      try {
        setError(await uploadPictureAction(form));
      } catch {
        setError(t("The upload didn't work. Check your internet and try again."));
      }
    });
  }

  return (
    <div className="space-y-5" aria-busy={pending}>
      <div>
        <input
          ref={input}
          type="file"
          accept="image/gif,image/jpeg,image/png,image/webp"
          aria-label={t("Picture or GIF")}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) upload(file);
          }}
        />
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={button.primary}
            disabled={pending}
            onClick={() => input.current?.click()}
          >
            {pending ? t("Saving…") : t("Upload a GIF or photo")}
          </button>
          {picture && (
            <button
              type="button"
              className={button.quiet}
              disabled={pending}
              onClick={() => choose("none")}
            >
              {t("Remove picture")}
            </button>
          )}
        </div>
        <p className="mt-2 text-muted">{t("GIFs can be up to 2 MB.")}</p>
      </div>
      <FormError>{error}</FormError>
      <div>
        <h3 className="text-xl font-bold">{t("Or pick a character")}</h3>
        <ul className="mt-3 grid grid-cols-3 gap-4 sm:grid-cols-6">
          {CHARACTERS.map((name) => (
            <li key={name}>
              <button
                type="button"
                aria-pressed={chosen === name}
                disabled={pending}
                onClick={() => choose(name)}
                className="group w-full cursor-pointer text-center leading-tight disabled:cursor-wait"
              >
                <span className="mx-auto block aspect-square w-full max-w-24 overflow-hidden rounded-card ring-offset-3 ring-offset-surface transition duration-300 ease-spring group-hover:-translate-y-1.5 group-hover:rotate-3 group-active:scale-90 group-aria-pressed:ring-4 group-aria-pressed:ring-accent">
                  <CharacterArt name={name} />
                </span>
                <span className="mt-2 block text-sm font-semibold group-aria-pressed:font-extrabold">{t(characterLabel(name))}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
