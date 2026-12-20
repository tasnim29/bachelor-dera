import { CharacterArt } from "./characters";
import { parsePicture } from "./picture";

type Props = { username: string; image: string | null; className?: string };

/** Decorative: always show the username next to it. */
export function Avatar({ username, image, className = "size-12 text-xl" }: Props) {
  const picture = parsePicture(image);
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-ink bg-peacock font-bold text-marigold ${className}`}
    >
      {picture?.kind === "character" ? (
        <CharacterArt name={picture.name} />
      ) : picture?.kind === "upload" ? (
        // Served from our own login-protected route, which next/image can't reach.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/avatar/${picture.id}`} alt="" className="size-full object-cover" />
      ) : (
        username.charAt(0).toUpperCase()
      )}
    </span>
  );
}
