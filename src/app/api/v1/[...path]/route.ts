import { db } from "@/db";
import { handle } from "@/features/api/routes";
import { auth } from "@/features/auth/auth";
import { toLang } from "@/lib/i18n";

const noStore = { "Cache-Control": "no-store" };

/**
 * The API for the mobile app. It only takes a bearer token, never the website's login cookie,
 * so another website can't use someone's login to call it.
 */
async function run(request: Request, { params }: RouteContext<"/api/v1/[...path]">) {
  const authorization = request.headers.get("authorization");
  const session = authorization ? await auth.api.getSession({ headers: new Headers({ authorization }) }) : null;
  if (!session) return Response.json({ error: "Log in first.", code: "logged-out" }, { status: 401, headers: noStore });

  const path = (await params).path.join("/");
  if (request.method === "POST" && path === "logout") {
    await auth.api.signOut({ headers: new Headers({ authorization: authorization! }) });
    return Response.json({ ok: true }, { headers: noStore });
  }
  const body = request.method === "GET" ? undefined : await request.json().catch(() => undefined);
  const { username, name, email, image } = session.user;
  const { status, body: result } = await handle(db, {
    method: request.method,
    path,
    user: { id: session.user.id, name, username: username ?? "", email, image: image ?? null },
    loginAt: session.session.createdAt,
    lang: toLang(request.headers.get("x-lang") ?? undefined),
    query: new URL(request.url).searchParams,
    body,
  });
  return Response.json(result, { status, headers: noStore });
}

export { run as GET, run as POST, run as DELETE };
