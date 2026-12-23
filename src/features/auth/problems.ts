import type { Plain, T } from "@/lib/i18n";

const messages: Record<string, Plain> = {
  USERNAME_IS_ALREADY_TAKEN: "Someone already has that username. Try a funnier one.",
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check both and try again.",
  USER_ALREADY_EXISTS: "This email already has an account. Log in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "This email already has an account. Log in instead.",
  INVALID_EMAIL: "That doesn't look like an email address.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters for your password.",
  PASSWORD_TOO_LONG: "That password is too long. Use up to 128 characters.",
  INVALID_TOKEN: "This link was already used or is too old. Ask for a new one.",
  RESET_PASSWORD_DISABLED: "Emails aren't set up yet. Ask whoever runs the app for help.",
};

/** What went wrong with a login request, in words. Shared with the mobile app. */
export function authProblem(t: T, error: { code?: string; status: number }): string {
  if (error.status === 429) return t("Too many tries. Wait a minute, then try again.");
  return t(messages[error.code ?? ""] ?? "Something went wrong on our side. Try again in a moment.");
}

/** Runs a login request. Returns what went wrong, or null when it worked. */
export async function tryAuth(
  t: T,
  request: () => Promise<{ error: { code?: string; status: number } | null }>,
): Promise<string | null> {
  try {
    const { error } = await request();
    return error ? authProblem(t, error) : null;
  } catch {
    return t("Couldn't reach the app. Check your internet and try again.");
  }
}
