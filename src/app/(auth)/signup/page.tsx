import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <>
      <h1 className="mb-7 text-4xl font-semibold tracking-tight">Create an account</h1>
      <AuthForm mode="signup" />
      <p className="mt-7 text-muted">
        Already have one?{" "}
        <Link href="/login" className="inline-block py-2 font-semibold text-accent underline underline-offset-4">
          Log in
        </Link>
      </p>
    </>
  );
}
