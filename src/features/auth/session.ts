import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

export type CurrentUser = { id: string; name: string; username: string; image: string | null };

const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Reads the login from the request. Call inside a <Suspense> boundary. */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  if (!session) return null;
  const { id, name, username, image } = session.user;
  return { id, name, username: username ?? "", image: image ?? null };
});

export async function requireUser(): Promise<CurrentUser> {
  return (await getUser()) ?? redirect("/login");
}

/** Only for the person's own profile. Emails are never shown to anyone else. */
export async function getMyEmail() {
  const session = await getSession();
  return session && { email: session.user.email, confirmed: session.user.emailVerified };
}
