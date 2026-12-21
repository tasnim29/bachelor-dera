"use client";

import { useState } from "react";
import { button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/client";

/** Shares a text through the phone's own share menu, or copies it where there is none. */
export function ShareButton({ text }: { text: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      // Closing the share menu counts as an error, and needs no message.
      await navigator.share({ text }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(text).then(() => setCopied(true), () => {});
  }

  return (
    <button type="button" onClick={share} className={button.primary}>
      <span aria-live="polite">{copied ? t("Copied") : t("Share")}</span>
    </button>
  );
}
