"use client";

import { button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

/** The browser's print window can also save the page as a PDF. */
export function PrintButton() {
  const t = useT();
  return (
    <button type="button" onClick={() => window.print()} className={button.primary}>
      {t("Print or save as PDF")}
    </button>
  );
}
