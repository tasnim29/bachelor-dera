import Link from "next/link";
import { getUser } from "@/features/auth/session";
import { getT } from "@/lib/i18n/server";
import { Avatar } from "./avatar";

/** Reads the login, so render it inside <Suspense>. */
export async function ProfileLink() {
  const t = await getT();
  const user = await getUser();
  if (!user) return null;
  return (
    <Link
      href="/profile"
      aria-label={t("Your profile, {name}", { name: user.name })}
      className="flex min-h-11 min-w-0 group items-center gap-2.5 font-bold"
    >
      <span className="hidden truncate lg:inline">{user.name}</span>
      <Avatar name={user.name} image={user.image} className="size-11 text-xl transition-transform duration-300 ease-spring group-hover:scale-110 group-hover:-rotate-6" />
    </Link>
  );
}
