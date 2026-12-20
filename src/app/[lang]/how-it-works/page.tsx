import Link from "next/link";
import { button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { ThemeToggle } from "@/components/ui/theme";
import { HowItWorks } from "@/features/landing/how-it-works";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("How it works");

/** The film on its own page, for everyone: the welcome page is only for people who aren't logged in. */
export default async function HowItWorksPage() {
  const t = await getT();
  return (
    <div className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
      <header className="flex items-center justify-between gap-2 py-4">
        <Link href="/" className="py-2 font-display text-2xl font-extrabold text-accent" lang="bn">
          ব্যাচেলর ডেরা
        </Link>
        <div className="flex">
          <LanguageToggle className="text-muted hover:bg-raised hover:text-ink" />
          <ThemeToggle className="text-muted hover:bg-raised hover:text-ink" />
        </div>
      </header>
      <main className="rise space-y-6">
        <HowItWorks as="h1" />
        <Link href="/" className={button.primary}>
          {t("Go to the front page")}
        </Link>
      </main>
    </div>
  );
}
