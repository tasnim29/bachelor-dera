// Type-checks the mobile app, which shares texts, money and types with the website.
// A change to the website that breaks the app fails here. The app's texts must all have Bangla in bn.ts.
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

const app = new URL("../mobile/", import.meta.url);
if (!existsSync(new URL("node_modules", app))) execSync("npm ci", { cwd: app, stdio: "inherit" });
execSync("npx tsc --noEmit", { cwd: app, stdio: "inherit" });
console.log("Mobile app types are fine.");
