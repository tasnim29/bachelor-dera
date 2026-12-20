import Link from "next/link";
import { Suspense, ViewTransition, type ReactNode } from "react";
import { Footer } from "@/components/app/footer";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { ThemeToggle } from "@/components/ui/theme";
import { ProfileLink } from "@/features/profile/profile-link";

export function AppShell({ nav, children }: { nav?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b-2 border-line bg-surface print:hidden">
        <div className="mx-auto flex min-h-[4.5rem] max-w-6xl items-center gap-1 px-4 sm:gap-3 sm:px-6">
          <Link
            href="/"
            className="py-2 font-display text-2xl font-extrabold text-accent transition-transform duration-300 ease-spring hover:-rotate-2"
            lang="bn"
          >
            ব্যাচেলর ডেরা
          </Link>
          <div className="flex-1 md:pl-6">{nav}</div>
          <LanguageToggle className="text-muted hover:bg-raised hover:text-ink" />
          <ThemeToggle className="text-muted hover:bg-raised hover:text-ink" />
          <Suspense fallback={<span className="size-11" />}>
            <ProfileLink />
          </Suspense>
        </div>
      </header>
      <ViewTransition enter="page" exit="page" default="none">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 md:pb-16 print:max-w-none print:p-0">{children}</main>
      </ViewTransition>
      <Footer who={nav ? "member" : "newcomer"} />
    </div>
  );
}
