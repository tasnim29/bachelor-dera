"use client";

import { createContext, useContext, type ReactNode } from "react";
import { translator, type Lang, type T } from ".";

const LangContext = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** For Client Components. */
export const useT = (): T => translator(useContext(LangContext));
