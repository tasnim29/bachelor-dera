import type { Metadata } from "next";
import { Baloo_Da_2, Nunito } from "next/font/google";
import { ThemeScript } from "@/components/ui/theme";
import "./globals.css";

const body = Nunito({ variable: "--font-body", subsets: ["latin"] });
// Headings, numbers and all Bangla text.
const round = Baloo_Da_2({ variable: "--font-round", subsets: ["bengali", "latin"] });

export const metadata: Metadata = {
  title: { default: "ব্যাচেলর ডেরা | Bachelor Dera", template: "%s | ব্যাচেলর ডেরা" },
  description: "Everything about your mess, in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${body.variable} ${round.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ThemeScript />
        {children}
      </body>
    </html>
  );
}
