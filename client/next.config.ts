import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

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

export default function config(phase: string): NextConfig {
  // next typegen also loads the build phase, but emits no application bundle.
  if (process.argv[2] === "typegen") return nextConfig;
  const production = phase === PHASE_PRODUCTION_BUILD;
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw && production) throw new Error("Set NEXT_PUBLIC_API_URL before building.");
  if (!raw && process.env.NODE_ENV === "production") return nextConfig;
  const url = new URL(raw || "http://localhost:5000");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
    (production && (url.protocol !== "https:" ||
      /(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/.test(url.hostname)))
  ) throw new Error("Use a bare API origin without /api and public HTTPS for production.");
  return { ...nextConfig, env: { NEXT_PUBLIC_API_URL: url.origin } };
}
