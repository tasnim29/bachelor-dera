import type { Metadata } from "next";
import Link from "next/link";
import { textLink } from "@/components/ui/button";
import { AuthForm } from "@/features/auth/auth-form";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <>
      <h1 className="mb-6 text-5xl leading-none font-extrabold">Create an account</h1>
      <AuthForm mode="signup" />
      <p className="mt-7 text-muted">
        Already have one?{" "}
        <Link href="/login" className={textLink}>
          Log in
        </Link>
      </p>
    </>
  );
}
