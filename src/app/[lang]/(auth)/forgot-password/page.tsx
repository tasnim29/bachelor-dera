import Link from "next/link";
import { textLink } from "@/components/ui/button";
import { ForgotForm } from "@/features/auth/password-forms";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Forgot your password?");

export default async function ForgotPasswordPage() {
  const t = await getT();
  return (
    <>
      <h1 className="mb-3 text-4xl leading-tight font-extrabold">{t("Forgot your password?")}</h1>
      <p className="mb-6 text-muted">{t("Write the email you signed up with, and we'll send you a link to choose a new one.")}</p>
      <ForgotForm />
      <p className="mt-7">
        <Link href="/login" className={textLink}>
          {t("Back to log in")}
        </Link>
      </p>
    </>
  );
}
