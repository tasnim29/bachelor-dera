"use client";

import { useState } from "react";
import { refreshDevice } from "@/features/reminders/use-device";
import { useT } from "@/lib/i18n/client";
import { LANG_COOKIE } from "@/lib/i18n/cookie";

/** Switches between English and Bangla, and remembers it on this device for a year. */
export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang } = useT();
  const [pending, setPending] = useState(false);
  const next = lang === "bn" ? "en" : "bn";

  async function change() {
    setPending(true);
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    // Reminders on this device follow the language. The page still changes if that fails.
    await refreshDevice().catch(() => {});
    // A full load, so no page in the old language stays in memory.
    window.location.reload();
  }

  return (
    <button
      type="button"
      onClick={change}
      disabled={pending}
      lang={next}
      aria-label={next === "bn" ? "বাংলায় দেখুন" : "Switch to English"}
      className={`min-h-11 shrink-0 cursor-pointer rounded-control px-2.5 font-bold transition-colors disabled:cursor-wait ${className}`}
    >
      {next === "bn" ? "বাংলা" : "English"}
    </button>
  );
}
