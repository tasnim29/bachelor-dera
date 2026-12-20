import Link from "next/link";

// The other tabs become links as their phases are built (docs/roadmap.md).
const upcoming = ["Meals", "Bazar", "Hisab"];

/** At the bottom on phones, in the header on wider screens. */
export function Nav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0"
    >
      <ul className="grid grid-cols-4 text-center md:flex md:gap-1">
        <li>
          <Link
            href="/"
            aria-current="page"
            className="relative flex min-h-14 items-center justify-center font-semibold text-accent before:absolute before:inset-x-6 before:top-0 before:h-0.5 before:bg-accent md:min-h-11 md:rounded-control md:bg-accent-soft md:px-4 md:before:hidden"
          >
            Home
          </Link>
        </li>
        {upcoming.map((name) => (
          <li
            key={name}
            className="flex min-h-14 flex-col items-center justify-center leading-tight text-muted md:min-h-11 md:flex-row md:gap-1.5 md:px-3"
          >
            {name}
            <span className="text-xs">soon</span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
