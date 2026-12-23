// Talks to the website's server: /api/auth to log in, /api/v1 for everything else.
import type { Lang } from "@/lib/i18n";

export const SERVER = process.env.EXPO_PUBLIC_API_URL ?? "https://bachelor-dera.vercel.app";
/** The server trusts this as the app's origin when it logs in. */
const ORIGIN = "bachelordera://";

/** Something the person can fix, already in their language, or a lost connection. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type Options = { method?: "GET" | "POST" | "DELETE"; body?: unknown; token: string | null; lang: Lang };

async function send(url: string, { method = "GET", body, token, lang }: Options, extra: Record<string, string> = {}) {
  try {
    return await fetch(url, {
      method,
      // The token is the only login. Cookies would make the server ask where the request comes from.
      credentials: "omit",
      headers: {
        "content-type": "application/json",
        "x-lang": lang,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...extra,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("", "offline", 0);
  }
}

/** Calls the API, and returns what it sends back. Throws an ApiError when something is wrong. */
export async function api<T>(path: string, options: Options): Promise<T> {
  const response = await send(`${SERVER}/api/v1/${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error ?? "", data.code ?? "server", response.status);
  return data as T;
}

/** Calls a login route. Returns the new token, if the server gave one. */
export async function authCall(path: string, body: unknown, lang: Lang): Promise<string | null> {
  const response = await send(`${SERVER}/api/auth/${path}`, { method: "POST", body, token: null, lang }, { origin: ORIGIN });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.message ?? "", data.code ?? "server", response.status);
  return response.headers.get("set-auth-token");
}
