import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { qualities: [60, 75] },
  experimental: { turbopackPluginRuntimeStrategy: "workerThreads" },
  cacheComponents: true,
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
