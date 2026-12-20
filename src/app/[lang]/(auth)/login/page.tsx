import Link from "next/link";
import { textLink } from "@/components/ui/button";
import { AuthForm } from "@/features/auth/auth-form";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Log in");

export default async function LoginPage() {
  const t = await getT();
  return (
    <>
      <h1 className="mb-6 text-5xl leading-none font-extrabold">{t("Log in")}</h1>
      <AuthForm mode="login" />
      <p className="mt-4">
        <Link href="/forgot-password" className={textLink}>
          {t("Forgot your password?")}
        </Link>
      </p>
      <p className="mt-3 text-muted">
        {t("New here?")}{" "}
        <Link href="/signup" className={textLink}>
          {t("Create an account")}
        </Link>
      </p>
    </>
  );
}
