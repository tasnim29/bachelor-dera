import type { Metadata } from "next";
import { Anek_Bangla } from "next/font/google";
import "./globals.css";

const anek = Anek_Bangla({
  variable: "--font-anek",
  subsets: ["bengali", "latin"],
});

export const metadata: Metadata = {
  title: "মেসের খাতা | Messer Khata",
  description: "Meals, bazar and month-end hisab for your mess.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anek.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
