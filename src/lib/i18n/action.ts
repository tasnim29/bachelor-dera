import "server-only";
import { cookies } from "next/headers";
import { toLang, translator, type T } from ".";
import { LANG_COOKIE } from "./cookie";

/** For Server Actions, which can't see the language in the address. */
export async function getActionT(): Promise<T> {
  return translator(toLang((await cookies()).get(LANG_COOKIE)?.value));
}
