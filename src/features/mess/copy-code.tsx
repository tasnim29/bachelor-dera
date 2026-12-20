"use client";

import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [label, setLabel] = useState("Copy code");

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setLabel("Copied");
    } catch {
      setLabel("Press and hold the code to copy it");
    }
    setTimeout(() => setLabel("Copy code"), 2500);
  }

  return (
    <button
      onClick={copy}
      className="min-h-11 cursor-pointer font-semibold underline decoration-2 underline-offset-4"
    >
      <span aria-live="polite">{label}</span>
    </button>
  );
}
