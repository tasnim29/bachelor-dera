import "server-only";
import { z } from "zod";

export const env = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    // Reminders are unavailable without these.
    VAPID_PUBLIC_KEY: z.string().min(1).optional(),
    VAPID_PRIVATE_KEY: z.string().min(1).optional(),
    // Emails are unavailable without a user and password.
    SMTP_HOST: z.string().min(1).default("smtp.gmail.com"),
    SMTP_PORT: z.coerce.number().int().default(465),
    SMTP_USER: z.string().min(1).optional(),
    // Google shows app passwords with spaces, which are not part of them.
    SMTP_PASSWORD: z.string().min(1).transform((text) => text.replaceAll(" ", "")).optional(),
    EMAIL_FROM: z.email().optional(),
  })
  // A line left blank in .env.local counts as not set.
  .parse(Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== "")));
