import Link from "next/link";
import { getUser } from "@/features/auth/session";
import { Avatar } from "./avatar";

/** Reads the login, so render it inside <Suspense>. */
export async function ProfileLink() {
  const user = await getUser();
  if (!user) return null;
  return (
    <Link
      href="/profile"
      aria-label={`Your profile, @${user.username}`}
      className="flex min-h-11 min-w-0 group items-center gap-2.5 font-bold"
    >
      <span className="hidden truncate lg:inline">@{user.username}</span>
      <Avatar username={user.username} image={user.image} className="size-11 text-xl transition-transform duration-300 ease-spring group-hover:scale-110 group-hover:-rotate-6" />
    </Link>
  );
}
