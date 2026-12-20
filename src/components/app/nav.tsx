import Link from "next/link";
import { ViewTransition } from "react";
import { NavIcon } from "@/components/art/nav-icons";

const links = [
  { href: "/", name: "Home" },
  { href: "/meals", name: "Meals" },
] as const;
// These become links as their phases are built (docs/roadmap.md).
const upcoming = ["Bazar", "Hisab"] as const;

const item =
  "group relative isolate flex min-h-16 flex-col items-center justify-center text-center text-sm leading-tight font-bold md:min-h-12 md:flex-row md:gap-2 md:px-4 md:text-base";

/** At the bottom on phones, in the header on wider screens. */
export function Nav({ current }: { current: (typeof links)[number]["href"] }) {
  return (
    <nav
      aria-label="Main"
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
                {name}
              </Link>
            </li>
          );
        })}
        {upcoming.map((name) => (
          <li key={name} className={`${item} text-muted`}>
            <NavIcon name={name} />
            <span>
              {name}
              <span className="block text-xs font-semibold md:ml-1.5 md:inline">soon</span>
            </span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
