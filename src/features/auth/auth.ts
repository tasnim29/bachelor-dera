import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { username } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/env";
import { parseUsername, USERNAME_MAX, USERNAME_MIN } from "./username";

export const auth = betterAuth({
  appName: "Bachelor Dera",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  plugins: [
    username({
      minUsernameLength: USERNAME_MIN,
      maxUsernameLength: USERNAME_MAX,
      usernameValidator: (name) => parseUsername(name) === name.toLowerCase(),
    }),
  ],
  // Usernames are public, so logging in takes the email.
  disabledPaths: ["/sign-in/username"],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // The plugin treats the username as optional. We always need one.
      if (ctx.path === "/sign-up/email" && !ctx.body?.username) {
        throw new APIError("BAD_REQUEST", { code: "INVALID_USERNAME", message: "Username is required" });
      }
    }),
  },
  // A login lasts 30 days. Server Components cannot extend the cookie, so it is not refreshed.
  session: { expiresIn: 60 * 60 * 24 * 30, disableSessionRefresh: true },
});
