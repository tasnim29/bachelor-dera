import type { Metadata } from "next";
import { Baloo_Da_2, Nunito } from "next/font/google";
import { ThemeScript } from "@/components/ui/theme";
import { LANGS } from "@/lib/i18n";
import { LangProvider } from "@/lib/i18n/client";
import { getT } from "@/lib/i18n/server";
import "../globals.css";

const body = Nunito({ variable: "--font-body", subsets: ["latin"] });
// Headings, numbers and all Bangla text.
const round = Baloo_Da_2({ variable: "--font-round", subsets: ["bengali", "latin"] });

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: "ব্যাচেলর ডেরা | Bachelor Dera", template: "%s | ব্যাচেলর ডেরা" },
    description: t("Everything about your mess, in one place."),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const { lang } = await getT();
  return (
    <html lang={lang} className={`${body.variable} ${round.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full">
        <ThemeScript />
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
