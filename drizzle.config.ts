import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { databaseUrl } from "./src/db/url";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Changing tables needs a direct connection where the host offers one.
const address = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: address ? databaseUrl(address) : "" },
  strict: true,
});
