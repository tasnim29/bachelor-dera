import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

export type CurrentUser = { id: string; name: string };

/** Reads the login from the request. Call inside a <Suspense> boundary. */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session ? { id: session.user.id, name: session.user.name } : null;
});

export async function requireUser(): Promise<CurrentUser> {
  return (await getUser()) ?? redirect("/login");
}
