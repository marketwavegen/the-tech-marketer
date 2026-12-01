import type { NextConfig } from "next";

// NEXT_DIST_DIR lets several agents build and serve this app side by side without sharing .next (e.g. NEXT_DIST_DIR=.next-a).
const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  // Same URL shape as WordPress: /post-slug/
  trailingSlash: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "thetechmarketer.com" }],
  },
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
