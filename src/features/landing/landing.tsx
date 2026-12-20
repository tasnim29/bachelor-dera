import Link from "next/link";
import type { CSSProperties } from "react";
import { BowlArt, FoodDoodles, PlateArt, WalletArt } from "@/components/art/food";
import { TableScene } from "@/components/art/table-scene";
import { Footer } from "@/components/app/footer";
import { button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { ThemeToggle } from "@/components/ui/theme";
import { getT } from "@/lib/i18n/server";
import { HowItWorks } from "./how-it-works";
import { SampleMonth } from "./sample-month";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

const steps = [
  { title: "Say if you're eating", text: "Tap lunch or dinner off when you'll miss it.", tint: "bg-lemon", Art: PlateArt },
  { title: "Know how much to cook", text: "The count includes everyone's guests.", tint: "bg-peach", Art: BowlArt },
  { title: "Split the cost fairly", text: "One meal rate, the same for everybody.", tint: "bg-leaf", Art: WalletArt },
] as const;

export async function Landing() {
  const t = await getT();
  return (
    <div className="min-h-dvh overflow-x-clip">
      <div className="relative isolate overflow-hidden bg-linear-to-br from-hero to-hero-end text-on-hero">
        <FoodDoodles id="landing-doodles" />
        <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <p className="font-display text-3xl font-extrabold" lang="bn">
            ব্যাচেলর ডেরা
          </p>
          <div className="flex">
            <LanguageToggle className="hover:bg-on-hero/10" />
            <ThemeToggle className="hover:bg-on-hero/10" />
          </div>
        </header>
        <div className="mx-auto grid max-w-6xl items-end gap-x-8 gap-y-6 px-4 pt-6 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="rise lg:self-center lg:pb-16">
            <h1 className="text-5xl leading-[0.98] font-extrabold sm:text-7xl">{t("Good food, fair hisab.")}</h1>
            <p className="mt-5 max-w-md text-xl leading-snug font-semibold">
              {t("Run your mess together: who's eating, what it costs and who owes what.")}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/signup" className={button.primary}>
                {t("Create an account")}
              </Link>
              <Link href="/login" className={button.quiet}>
                {t("Log in")}
              </Link>
            </div>
          </div>
          <div className="rise" style={order(3)}>
            <TableScene className="mx-auto w-full max-w-2xl" />
          </div>
        </div>
      </div>
      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        <HowItWorks />
        <ul className="grid gap-5 md:grid-cols-3">
          {steps.map(({ title, text, tint, Art }, i) => (
            <li key={title} className="rise" style={order(i + 2)}>
              <div className={`card lift flex h-full items-center gap-4 p-5 md:flex-col md:items-start ${tint}`}>
                <Art className="art size-24 shrink-0 md:size-36" />
                <div>
                  <h2 className="text-2xl leading-tight font-bold">{t(title)}</h2>
                  <p className="mt-1">{t(text)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <SampleMonth />
      </main>
      <Footer who="visitor" />
    </div>
  );
}
