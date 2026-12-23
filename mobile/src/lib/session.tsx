// Who is logged in. The token stays in the phone's secure storage until logging out.
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { authProblem } from "@/features/auth/problems";
import { api, ApiError, authCall } from "./api";
import { useLang } from "./lang";
import { clearReminders } from "./reminders";
import { read, write } from "./storage";

const KEY = "token";

type SignUp = { name: string; username: string; email: string; password: string };
type Value = {
  /** Undefined while the phone is still reading it. */
  token: string | null | undefined;
  logIn: (email: string, password: string) => Promise<string | null>;
  signUp: (details: SignUp) => Promise<string | null>;
  logOut: () => Promise<void>;
  /** Checks the password with a fresh login, then deletes the account. Returns what went wrong, or null. */
  deleteAccount: (email: string, password: string) => Promise<string | null>;
  /** Calls the API with the login. Logs out by itself when the server no longer knows the token. */
  call: <T>(path: string, options?: { method?: "GET" | "POST" | "DELETE"; body?: unknown }) => Promise<T>;
};
const SessionContext = createContext<Value | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { lang, t } = useLang();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    read(KEY).then(setToken, () => setToken(null));
  }, []);

  const keep = async (next: string | null) => {
    await write(KEY, next);
    setToken(next);
  };

  /** Turns a failed login into words. Returns null when it worked. */
  const attempt = async (path: string, body: unknown): Promise<string | null> => {
    try {
      const next = await authCall(path, body, lang);
      if (!next) return t("Something went wrong on our side. Try again in a moment.");
      await keep(next);
      return null;
    } catch (error) {
      if (!(error instanceof ApiError) || error.code === "offline") return t("Couldn't reach the app. Check your internet and try again.");
      return authProblem(t, error);
    }
  };

  const call = useCallback(
    async <T,>(path: string, options: { method?: "GET" | "POST" | "DELETE"; body?: unknown } = {}) => {
      try {
        return await api<T>(path, { ...options, token: token ?? null, lang });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) await keep(null);
        throw error;
      }
    },
    [token, lang],
  );

  const value: Value = {
    token,
    logIn: (email, password) => attempt("sign-in/email", { email: email.trim(), password }),
    signUp: (details) => attempt("sign-up/email", { ...details, email: details.email.trim() }),
    logOut: async () => {
      await call("logout", { method: "POST" }).catch(() => {});
      await clearReminders();
      await keep(null);
    },
    call,
    deleteAccount: async (email, password) => {
      let fresh: string | null;
      try {
        fresh = await authCall("sign-in/email", { email, password }, lang);
      } catch (error) {
        if (!(error instanceof ApiError) || error.code === "offline") return t("Couldn't reach the app. Check your internet and try again.");
        // A wrong password says so, as on the website.
        return error.code === "INVALID_EMAIL_OR_PASSWORD" ? t("Write your password again.") : authProblem(t, error);
      }
      try {
        await api("account", { method: "DELETE", token: fresh, lang });
      } catch (error) {
        await api("logout", { method: "POST", token: fresh, lang }).catch(() => {});
        return error instanceof ApiError && error.message ? error.message : t("That didn't work. Check your internet and try again.");
      }
      await clearReminders();
      await keep(null);
      return null;
    },
  };
  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): Value {
  const value = use(SessionContext);
  if (!value) throw new Error("useSession needs SessionProvider");
  return value;
}
