import { ResetForm } from "@/features/auth/password-forms";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Choose a new password");

export default async function ResetPasswordPage() {
  const t = await getT();
  return (
    <>
      <h1 className="mb-6 text-4xl leading-tight font-extrabold">{t("Choose a new password")}</h1>
      <ResetForm />
    </>
  );
}
