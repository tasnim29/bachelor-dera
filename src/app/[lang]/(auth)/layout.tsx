import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FoodDoodles } from "@/components/art/food";
import { TableScene } from "@/components/art/table-scene";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { ThemeToggle } from "@/components/ui/theme";
import { getUser } from "@/features/auth/session";

async function SkipIfLoggedIn() {
  if (await getUser()) redirect("/");
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <div className="relative min-h-dvh lg:grid lg:grid-cols-2">
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <div className="relative isolate flex flex-col justify-between overflow-hidden bg-linear-to-br from-hero to-hero-end text-on-hero">
        <FoodDoodles id="auth-doodles" />
        <div className="px-4 pt-5 sm:px-10 lg:pt-10">
          <Link href="/" className="font-display text-3xl font-extrabold" lang="bn">
            ব্যাচেলর ডেরা
          </Link>
          <p className="font-display text-lg font-semibold lg:text-xl" lang="bn">
            মেসের সবকিছু, এক জায়গায়।
          </p>
        </div>
        <TableScene className="mx-auto mt-3 w-64 sm:w-80 lg:w-full lg:max-w-2xl lg:px-6" />
      </div>
      <div className="absolute top-4 right-4 flex text-on-hero lg:text-muted">
        <LanguageToggle className="lg:hover:bg-raised" />
        <ThemeToggle className="lg:hover:bg-raised" />
      </div>
      <main className="rise mx-auto w-full max-w-md px-4 py-9 sm:px-6 lg:self-center">{children}</main>
    </div>
  );
}
