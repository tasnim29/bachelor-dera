// What Vercel runs for each release. Only the real site changes the database, before the new code goes live.
import { execSync } from "node:child_process";

const run = (command: string) => execSync(command, { stdio: "inherit" });
if (process.env.VERCEL_ENV === "production") run("pnpm db:migrate");
run("pnpm build");
