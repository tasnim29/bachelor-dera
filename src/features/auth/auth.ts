import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { bearer, username } from "better-auth/plugins";
import { after } from "next/server";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import type { T } from "@/lib/i18n";
import { getActionT } from "@/lib/i18n/action";
import { canEmail, sendEmail, type Email } from "@/lib/email";
import { resetEmail, welcomeEmail } from "./emails";
import { parseUsername, USERNAME_MAX, USERNAME_MIN } from "./username";

/**
 * Writes an email in the language of the request and sends it after the answer has gone out,
 * so nobody can tell from the waiting time whether an address has an account.
 */
async function email(to: string, make: (t: T) => Email) {
  const t = await getActionT();
  after(() => sendEmail(to, make(t)).catch((error) => console.error("An email could not be sent", error)));
}

export const auth = betterAuth({
  appName: "Bachelor Dera",
  baseURL: env.BETTER_AUTH_URL,
  // The mobile app says it is this when it logs in.
  trustedOrigins: ["bachelordera://"],
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Whoever knew the old password is logged out everywhere.
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    // After the #, the secret is never sent to a server or written in its logs.
    sendResetPassword: canEmail
      ? ({ user, token }) => email(user.email, (t) => resetEmail(t, `${env.BETTER_AUTH_URL}/reset-password#${token}`))
      : undefined,
  },
  // People can use the app before confirming.
  emailVerification: canEmail
    ? {
        sendOnSignUp: true,
        expiresIn: 60 * 60 * 24 * 7,
        sendVerificationEmail: ({ user, token }) =>
          email(user.email, (t) =>
            welcomeEmail(t, `${env.BETTER_AUTH_URL}/api/auth/verify-email?token=${token}&callbackURL=%2Femail-confirmed`),
          ),
      }
    : undefined,
  plugins: [
    // The mobile app sends its login as a token. Only /api/v1 and /api/auth read it.
    bearer(),
    username({
      minUsernameLength: USERNAME_MIN,
      maxUsernameLength: USERNAME_MAX,
      usernameValidator: (name) => parseUsername(name) === name.toLowerCase(),
    }),
  ],
  // Usernames are public, so logging in takes the email.
  // The welcome email goes out once, at sign-up.
  disabledPaths: ["/sign-in/username", "/send-verification-email"],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // The plugin treats the username as optional. We always need one.
      if (ctx.path === "/sign-up/email" && !ctx.body?.username) {
        throw new APIError("BAD_REQUEST", { code: "INVALID_USERNAME", message: "Username is required" });
      }
    }),
  },
  // Counted in the database, so the limits hold even when several servers run.
  rateLimit: { storage: "database" },
  // A login lasts 30 days. Server Components cannot extend the cookie, so it is not refreshed.
  session: { expiresIn: 60 * 60 * 24 * 30, disableSessionRefresh: true },
});
