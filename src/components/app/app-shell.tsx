import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ThemeToggle } from "@/components/ui/theme";
import { ProfileLink } from "@/features/profile/profile-link";

export function AppShell({ nav, children }: { nav?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="py-2 font-bn text-xl font-bold text-accent" lang="bn">
            ব্যাচেলর ডেরা
          </Link>
          <div className="flex-1 md:pl-6">{nav}</div>
          <ThemeToggle className="text-muted hover:bg-raised hover:text-ink" />
          <Suspense fallback={<span className="size-10" />}>
            <ProfileLink />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 sm:pt-8 md:pb-16">{children}</main>
    </div>
  );
}
