import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LineFlower } from "@/components/ui/line-flower";
import { ThemeToggle } from "@/components/ui/theme";
import { getUser } from "@/features/auth/session";

async function SkipIfLoggedIn() {
  if (await getUser()) redirect("/");
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative min-h-dvh lg:grid lg:grid-cols-2">
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <div className="relative isolate overflow-hidden bg-panel text-on-panel">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(80%_70%_at_50%_100%,rgb(53_208_181/0.26),transparent_70%)]"
        />
        <div className="px-4 pt-6 pb-10 sm:px-10 lg:pt-10">
          <Link href="/" className="font-bn text-2xl font-bold" lang="bn">
            ব্যাচেলর ডেরা
          </Link>
          <p className="mt-2 font-bn text-panel-muted lg:text-lg" lang="bn">
            মেসের সবকিছু, এক জায়গায়।
          </p>
        </div>
        <LineFlower className="absolute -right-24 -bottom-36 -z-10 size-72 text-glow/60 lg:-bottom-48 lg:left-1/2 lg:size-[46rem] lg:-translate-x-1/2" />
      </div>
      <ThemeToggle className="absolute top-4 right-4 text-panel-muted lg:text-muted lg:hover:bg-raised" />
      <main className="rise mx-auto w-full max-w-md px-4 py-10 sm:px-6 lg:self-center">{children}</main>
    </div>
  );
}
