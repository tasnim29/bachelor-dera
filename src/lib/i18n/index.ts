// English and Bangla. The English text is the key, and bn.ts holds the Bangla for it.
// A text with no Bangla is a type error, so nothing can be left untranslated.
import { createElement, Fragment, type ReactNode } from "react";
import { formatDate } from "@/lib/dates";
import { formatTaka } from "@/lib/money";
import { bn } from "./bn";

export const LANGS = ["en", "bn"] as const;
export type Lang = (typeof LANGS)[number];
export const toLang = (value: string | undefined): Lang => (value === "bn" ? "bn" : "en");

type Text = keyof typeof bn;
/** The names in a text, such as "month" in "{month} bazar". */
type Names<K> = K extends `${string}{${infer Name}}${infer Rest}` ? Name | Names<Rest> : never;
/** Texts with nothing to fill in. */
export type Plain = { [K in Text]: [Names<K>] extends [never] ? K : never }[Text];
type Values<K, V> = [Names<K>] extends [never] ? [] : [Record<Names<K>, V>];

/** Translates, and writes dates, money and numbers the way the language does. */
export type T = {
  <K extends Text>(text: K, ...values: Values<K, string | number>): string;
  /** Like calling it, but the values can be elements. */
  rich<K extends Text>(text: K, ...values: Values<K, ReactNode>): ReactNode[];
  date(date: string, options: Intl.DateTimeFormatOptions): string;
  taka(paisa: number): string;
  number(value: number): string;
  lang: Lang;
};

const toBangla = (text: string) => text.replace(/\d/g, (digit) => String.fromCharCode(0x09e6 + Number(digit)));

const MONTHS = "জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর".split(" ");
const DAYS = "রবিবার সোমবার মঙ্গলবার বুধবার বৃহস্পতিবার শুক্রবার শনিবার".split(" ");
const SHORT_DAYS = "রবি সোম মঙ্গল বুধ বৃহঃ শুক্র শনি".split(" ");

// Written out here because servers and browsers spell some Bangla months differently.
function banglaDate(date: string, { weekday, day, month, year }: Intl.DateTimeFormatOptions): string {
  const d = new Date(`${date}T00:00:00Z`);
  const name = weekday && (weekday === "short" ? SHORT_DAYS : DAYS)[d.getUTCDay()];
  const rest = [day && d.getUTCDate(), month && MONTHS[d.getUTCMonth()], year && d.getUTCFullYear()];
  return toBangla([name, rest.filter(Boolean).join(" ")].filter(Boolean).join(", "));
}

function make(lang: Lang): T {
  const write = lang === "bn" ? toBangla : (text: string) => text;
  const find = (text: Text): string => (lang === "bn" ? bn[text] : text);
  const show = (value: string | number) => (typeof value === "number" ? write(String(value)) : value);

  const t = (text: Text, values: Record<string, string | number> = {}) =>
    find(text).replace(/\{(\w+)\}/g, (_, name: string) => show(values[name]));
  const rich = (text: Text, values: Record<string, ReactNode> = {}) =>
    find(text)
      .split(/\{(\w+)\}/)
      .map((part, i) => createElement(Fragment, { key: i }, i % 2 ? values[part] : part));
  return Object.assign(t, {
    rich,
    date: lang === "bn" ? banglaDate : formatDate,
    taka: (paisa: number) => write(formatTaka(paisa)),
    number: (value: number) => write(String(value)),
    lang,
  }) as T;
}

const translators = { en: make("en"), bn: make("bn") };
export const translator = (lang: Lang): T => translators[lang];
