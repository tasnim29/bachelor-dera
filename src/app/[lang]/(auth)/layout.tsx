import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthFrame } from "@/features/auth/auth-frame";
import { getUser } from "@/features/auth/session";

async function SkipIfLoggedIn() {
  if (await getUser()) redirect("/");
  return null;
}

export default function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  return (
    <>
      <Suspense>
        <SkipIfLoggedIn />
      </Suspense>
      <AuthFrame>{children}</AuthFrame>
    </>
  );
}
