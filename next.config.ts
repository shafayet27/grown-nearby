import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  // Development only: lets a phone on the same Wi-Fi or hotspot use the dev site.
  // Without this, Next.js 16 blocks the scripts on other devices and buttons don't work.
  allowedDevOrigins: ["192.168.*.*", "172.16.*.*", "172.20.*.*", "10.*.*.*", "*.local"],

  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Search and category addresses (/?q=eggs, /?main=organic) are served by the browse page, so the
  // plain home page doesn't have to wait to find out whether a filter was asked for.
  async rewrites() {
    return {
      beforeFiles: ["q", "main", "cat", "organic"].map((key) => ({
        source: "/",
        has: [{ type: "query" as const, key }],
        destination: "/browse",
      })),
      afterFiles: [],
      fallback: [],
    };
  },
  partialPrefetching: true,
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
