import type { Metadata } from "next";
import Link from "next/link";
import { PlateArt } from "@/components/art/food";
import { button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center px-4 text-center">
      <PlateArt className="size-48" full={false} />
      <h1 className="mt-4 text-4xl font-extrabold">This plate is empty</h1>
      <p className="mt-2 mb-6 text-lg text-muted">There&apos;s no page at this address.</p>
      <Link href="/" className={button.primary}>
        Go to the front page
      </Link>
    </main>
  );
}
