import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

export type CurrentUser = { id: string; name: string; username: string; image: string | null };

/** Reads the login from the request. Call inside a <Suspense> boundary. */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, username, image } = session.user;
  return { id, name, username: username ?? "", image: image ?? null };
});

export async function requireUser(): Promise<CurrentUser> {
  return (await getUser()) ?? redirect("/login");
}
