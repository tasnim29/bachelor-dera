import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Rosette } from "@/components/ui/rosette";
import { getUser } from "@/features/auth/session";

async function SkipIfLoggedIn() {
  if (await getUser()) redirect("/home");
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <div className="relative overflow-hidden bg-peacock text-paper">
        <div className="h-3 bg-marigold" />
        <div className="scallop" />
        <div className="relative z-10 px-6 pt-6 pb-10 sm:px-10 lg:pt-12">
          <Link href="/" className="text-3xl font-bold text-marigold" lang="bn">
            ব্যাচেলর ডেরা
          </Link>
          <p className="mt-1 max-w-36 text-lg leading-snug text-paper/85 lg:max-w-none" lang="bn">
            মেসের সবকিছু, এক জায়গায়।
          </p>
        </div>
        <Rosette className="absolute -right-16 -bottom-16 w-52 lg:-bottom-32 lg:-left-32 lg:w-[38rem]" />
      </div>
      <main className="mx-auto w-full max-w-md px-6 py-10 lg:self-center">{children}</main>
    </div>
  );
}
