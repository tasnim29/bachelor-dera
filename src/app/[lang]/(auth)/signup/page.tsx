import Link from "next/link";
import { textLink } from "@/components/ui/button";
import { AuthForm } from "@/features/auth/auth-form";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Create an account");

export default async function SignupPage() {
  const t = await getT();
  return (
    <>
      <h1 className="mb-6 text-5xl leading-none font-extrabold">{t("Create an account")}</h1>
      <AuthForm mode="signup" />
      <p className="mt-7 text-muted">
        {t("Already have one?")}{" "}
        <Link href="/login" className={textLink}>
          {t("Log in")}
        </Link>
      </p>
    </>
  );
}
