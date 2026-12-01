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
  experimental: {
    // Hostinger's build sandbox cannot start Turbopack's helper child processes (build log: "node process exited
    // before we could connect to it" while processing CSS). Worker threads run inside the build process instead.
    // Node 24.13.1+ falls back to child processes by itself (Hostinger builds on Node 22).
    turbopackPluginRuntimeStrategy: "workerThreads",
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
