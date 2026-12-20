import Link from "next/link";
import { FoodDoodles } from "@/components/art/food";
import { getT } from "@/lib/i18n/server";

const groups = {
  visitor: [
    {
      title: "Start here",
      links: [
        { href: "/signup", name: "Create an account" },
        { href: "/login", name: "Log in" },
        { href: "/how-it-works", name: "How it works" },
      ],
    },
  ],
  newcomer: [
    {
      title: "You",
      links: [
        { href: "/", name: "Find a mess" },
        { href: "/profile", name: "Profile" },
        { href: "/how-it-works", name: "How it works" },
      ],
    },
  ],
  member: [
    {
      title: "Your mess",
      links: [
        { href: "/", name: "Home" },
        { href: "/meals", name: "Meals" },
        { href: "/bazar", name: "Bazar" },
        { href: "/hisab", name: "Hisab" },
      ],
    },
    {
      title: "Handy",
      links: [
        { href: "/hisab/report", name: "Month report" },
        { href: "/profile#reminders", name: "Reminders" },
        { href: "/profile", name: "Profile" },
        { href: "/how-it-works", name: "How it works" },
      ],
    },
  ],
} as const;

/** The end of every page. `member` leaves room for the menu at the bottom of phones. */
export async function Footer({ who }: { who: keyof typeof groups }) {
  const t = await getT();
  return (
    <footer
      className={`relative isolate overflow-hidden bg-linear-to-br from-hero to-hero-end text-on-hero print:hidden ${who === "member" ? "pb-20 md:pb-0" : ""}`}
    >
      <FoodDoodles id="footer-doodles" />
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:justify-between">
        <div>
          <p className="font-display text-3xl leading-tight font-extrabold" lang="bn">
            ব্যাচেলর ডেরা
          </p>
          <p className="font-display text-lg font-semibold" lang="bn">
            মেসের সবকিছু, এক জায়গায়।
          </p>
        </div>
        <nav aria-label={t("Footer")} className="grid grid-cols-2 gap-x-10 sm:flex sm:gap-x-16">
          {groups[who].map(({ title, links }) => (
            <div key={title}>
              <h2 className="mb-1 text-lg font-bold">{t(title)}</h2>
              <ul>
                {links.map(({ href, name }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex min-h-11 items-center font-semibold decoration-2 underline-offset-4 hover:underline"
                    >
                      {t(name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
