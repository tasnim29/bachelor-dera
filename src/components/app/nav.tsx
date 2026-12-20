import Link from "next/link";
import { ViewTransition } from "react";
import { NavIcon } from "@/components/art/nav-icons";
import { getT } from "@/lib/i18n/server";

const links = [
  { href: "/", name: "Home" },
  { href: "/meals", name: "Meals" },
  { href: "/bazar", name: "Bazar" },
  { href: "/hisab", name: "Hisab" },
] as const;

const item =
  "group relative isolate flex min-h-16 flex-col items-center justify-center text-center text-sm leading-tight font-bold md:min-h-12 md:flex-row md:gap-2 md:px-4 md:text-base";

/** At the bottom on phones, in the header on wider screens. */
export async function Nav({ current }: { current: (typeof links)[number]["href"] }) {
  const t = await getT();
  return (
    <nav
      aria-label={t("Main")}
      className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-surface px-2 pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:p-0"
    >
      <ul className="grid grid-cols-4 md:flex md:gap-1">
        {links.map(({ href, name }) => {
          const active = href === current;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`${item} transition-colors ${active ? "text-accent-strong" : "text-muted hover:text-ink"}`}
              >
                {active && (
                  <ViewTransition name="nav-pill" share="nav-pill" default="none">
                    <span className="absolute inset-x-1 inset-y-1.5 -z-10 rounded-control bg-peach md:inset-0" />
                  </ViewTransition>
                )}
                <NavIcon name={name} />
                {t(name)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
