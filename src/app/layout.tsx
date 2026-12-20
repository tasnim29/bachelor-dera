import type { Metadata } from "next";
import { Anek_Bangla } from "next/font/google";
import "./globals.css";

const anek = Anek_Bangla({
  variable: "--font-anek",
  subsets: ["bengali", "latin"],
});

export const metadata: Metadata = {
  title: { default: "ব্যাচেলর ডেরা | Bachelor Dera", template: "%s | ব্যাচেলর ডেরা" },
  description: "Everything about your mess, in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anek.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
