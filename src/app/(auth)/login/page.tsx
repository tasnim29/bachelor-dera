import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-7 text-4xl font-semibold tracking-tight">Log in</h1>
      <AuthForm mode="login" />
      <p className="mt-7 text-muted">
        New here?{" "}
        <Link href="/signup" className="inline-block py-2 font-semibold text-accent underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </>
  );
}
