import Link from "next/link";
import { PlateArt } from "@/components/art/food";
import { button } from "@/components/ui/button";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("Page not found");

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center px-4 text-center">
      <PlateArt className="size-48" full={false} />
      <h1 className="mt-4 text-4xl font-extrabold">{t("This plate is empty")}</h1>
      <p className="mt-2 mb-6 text-lg text-muted">{t("There's no page at this address.")}</p>
      <Link href="/" className={button.primary}>
        {t("Go to the front page")}
      </Link>
    </main>
  );
}
