import Link from "next/link";
import { LogoutButton } from "@/features/auth/logout-button";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh">
      <header className="bg-peacock text-paper">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-2">
          <Link href="/home" className="py-2 text-2xl font-bold text-marigold" lang="bn">
            ব্যাচেলর ডেরা
          </Link>
          <LogoutButton />
        </div>
        <div className="h-1.5 bg-marigold" />
      </header>
      <div className="scallop" />
      <main className="mx-auto max-w-3xl px-5 pt-8 pb-32">{children}</main>
    </div>
  );
}
