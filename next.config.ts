import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
