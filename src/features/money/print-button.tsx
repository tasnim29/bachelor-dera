"use client";

import { button } from "@/components/ui/button";

/** The browser's print window can also save the page as a PDF. */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={button.primary}>
      Print or save as PDF
    </button>
  );
}
