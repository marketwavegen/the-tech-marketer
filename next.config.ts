import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
