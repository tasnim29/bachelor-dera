import type { Metadata } from "next";
import { lang } from "next/root-params";
import { toLang, translator, type Plain, type T } from ".";

/** For Server Components. Server Actions use `getActionT` instead. */
export async function getT(): Promise<T> {
  return translator(toLang(await lang()));
}

/** Use as `export const generateMetadata = pageTitle("Meals")`. */
export const pageTitle = (title: Plain) => async (): Promise<Metadata> => ({ title: (await getT())(title) });
