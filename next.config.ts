import type { NextConfig } from "next";

// NEXT_DIST_DIR lets several agents build and serve this app side by side without sharing .next (e.g. NEXT_DIST_DIR=.next-a).
const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  // WordPress data is refreshed in the background, so visitors almost never wait for WordPress. WordPress also calls
  // /api/revalidate on publish/update (tag "wp"), so edits show within seconds.
  //   content: lists (home, categories, topics): refresh every 5 min, kept up to 7 days if nobody visits.
  //   article: single posts and pages: refresh every hour, kept up to 30 days.
  cacheLife: {
    content: { stale: 300, revalidate: 300, expire: 7 * 86400 },
    article: { stale: 300, revalidate: 3600, expire: 30 * 86400 },
  },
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
