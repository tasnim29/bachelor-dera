import type { NextConfig } from "next";
import { LANG_COOKIE } from "./src/lib/i18n/cookie";

// Everything except the API, Next.js's own files and the files that have no language.
const PAGE = "/:path((?!api/|_next/|__nextjs|sw\\.js|manifest\\.webmanifest|icon-|apple-icon|badge\\.png|favicon\\.ico|video/).+)";
const bangla = [{ type: "cookie" as const, key: LANG_COOKIE, value: "bn" }];

const nextConfig: NextConfig = {
  // Pages live in app/[lang]. A cookie picks the language, so addresses stay the same. No cookie means English.
  rewrites: async () => ({
    beforeFiles: [
      // Each rule sees what the one before it made, so the front page comes last.
      { source: PAGE, has: bangla, destination: "/bn/:path" },
      { source: PAGE, missing: bangla, destination: "/en/:path" },
      { source: "/", has: bangla, destination: "/bn" },
      { source: "/", missing: bangla, destination: "/en" },
    ],
    afterFiles: [],
    fallback: [],
  }),
  cacheComponents: true,
  partialPrefetching: true,
  // Everything lives at one address now. These keep old links working.
  redirects: async () =>
    ["/home", "/start"].map((source) => ({ source, destination: "/", permanent: false })),
  // Profile pictures can be 2 MB, plus a little for the form around them.
  experimental: { serverActions: { bodySizeLimit: "2200kb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
