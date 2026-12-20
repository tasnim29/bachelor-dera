import type { Metadata } from "next";
import Link from "next/link";
import { textLink } from "@/components/ui/button";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-6 text-5xl leading-none font-extrabold">Log in</h1>
      <AuthForm mode="login" />
      <p className="mt-7 text-muted">
        New here?{" "}
        <Link href="/signup" className={textLink}>
          Create an account
        </Link>
      </p>
    </>
  );
}
