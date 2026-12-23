// `user.image` holds "character:egg" or "upload:<id>". Anything else shows the first letter.
export const CHARACTERS = ["egg", "chili", "tea", "fish", "chicken", "pot"] as const;
export type Character = (typeof CHARACTERS)[number];

/** Each character's name, for the website and the mobile app. */
export const CHARACTER_LABELS = {
  egg: "Sleepy egg",
  chili: "Angry chilli",
  tea: "Happy tea",
  fish: "Ilish king",
  chicken: "Surprised chicken",
  pot: "Cool handi",
} as const satisfies Record<Character, string>;
export type Picture = { kind: "character"; name: Character } | { kind: "upload"; id: string } | null;

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export function isCharacter(name: unknown): name is Character {
  return CHARACTERS.includes(name as Character);
}

export function parsePicture(image: string | null | undefined): Picture {
  const [kind, value] = (image ?? "").split(":");
  if (kind === "character" && isCharacter(value)) return { kind, name: value };
  if (kind === "upload" && /^[0-9a-f-]{36}$/.test(value ?? "")) return { kind, id: value };
  return null;
}

/** Finds the real image type from the file's first bytes. File names and labels can lie. */
export function imageType(bytes: Uint8Array): string | null {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (text(0, 6) === "GIF87a" || text(0, 6) === "GIF89a") return "image/gif";
  if (text(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (text(0, 3) === "\xff\xd8\xff") return "image/jpeg";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  return null;
}
