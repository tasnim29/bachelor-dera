import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// Forms go through /api/auth so that its rate limits apply.
export const authClient = createAuthClient({ plugins: [usernameClient()] });
