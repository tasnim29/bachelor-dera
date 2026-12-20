import type { Metadata } from "next";
import { Geist, Noto_Sans_Bengali } from "next/font/google";
import { ThemeScript } from "@/components/ui/theme";
import "./globals.css";

const latin = Geist({ variable: "--font-latin", subsets: ["latin"] });
const bangla = Noto_Sans_Bengali({ variable: "--font-bangla", subsets: ["bengali"] });

export const metadata: Metadata = {
  title: { default: "ব্যাচেলর ডেরা | Bachelor Dera", template: "%s | ব্যাচেলর ডেরা" },
  description: "Everything about your mess, in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${latin.variable} ${bangla.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ThemeScript />
        {children}
      </body>
    </html>
  );
}
