// English by default, with Bangla a tap away, as on the website. The texts are the website's own.
import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { translator, type Lang, type T } from "@/lib/i18n";
import { read, write } from "./storage";

type Value = { lang: Lang; t: T; setLang: (lang: Lang) => void };
const LangContext = createContext<Value | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    read("lang").then((saved) => saved === "bn" && setLangState("bn"));
  }, []);
  const setLang = (next: Lang) => {
    setLangState(next);
    write("lang", next);
  };
  return <LangContext value={{ lang, t: translator(lang), setLang }}>{children}</LangContext>;
}

export function useLang(): Value {
  const value = use(LangContext);
  if (!value) throw new Error("useLang needs LangProvider");
  return value;
}
