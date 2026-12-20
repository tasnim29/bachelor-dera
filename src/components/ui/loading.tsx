"use client";

import { PotArt } from "@/components/art/food";
import { useT } from "@/lib/i18n/client";

export function Loading() {
  const t = useT();
  return (
    <div role="status" className="grid min-h-[60vh] place-content-center justify-items-center gap-5">
      <PotArt className="size-36" />
      <p className="font-display text-xl font-bold">{t("Warming things up…")}</p>
    </div>
  );
}
