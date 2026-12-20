import Link from "next/link";
import { Suspense } from "react";
import { button } from "@/components/ui/button";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Confirm your email");

type Props = PageProps<"/[lang]/email-confirmed">;

/** Where the link in the welcome email ends up. */
async function Result({ searchParams }: Pick<Props, "searchParams">) {
  const t = await getT();
  const { error } = await searchParams;
  return (
    <>
      <h1 className="mb-3 text-4xl leading-tight font-extrabold">
        {error ? t("This link doesn't work any more") : t("Your email is confirmed")}
      </h1>
      <p className="mb-6 text-lg">
        {error
          ? t("It may be too old. You can send yourself a new one from your profile.")
          : t("If you ever forget your password, we can send you a link.")}
      </p>
      <Link href={error ? "/profile" : "/"} className={button.primary}>
        {error ? t("Go to my profile") : t("Open the app")}
      </Link>
    </>
  );
}

export default function EmailConfirmedPage({ searchParams }: Props) {
  return (
    <Suspense>
      <Result searchParams={searchParams} />
    </Suspense>
  );
}
