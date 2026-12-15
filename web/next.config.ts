import path from "path";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from "next/constants";
import type { NextConfig } from "next";

// The monorepo hoists dependencies to the workspace root, so both file
// tracing and Turbopack's module resolution have to be rooted there.
const workspaceRoot = path.join(__dirname, "..");

const nextConfig: NextConfig = {
  outputFileTracingRoot: workspaceRoot,
  turbopack: {
    root: workspaceRoot,
  },
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    turbopackRustReactCompiler: true,
  },
  async rewrites() {
    const target = process.env.API_ORIGIN?.replace(/\/$/, "");

    if (!target) {
      return [];
    }

    return [{ destination: `${target}/:path*`, source: "/api-proxy/:path*" }];
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_SERVER) {
    const required = ["BETTER_AUTH_SECRET", "NEXT_PUBLIC_API_URL"];
    const publicApi = process.env.NEXT_PUBLIC_API_URL?.trim();
    if (publicApi && /(?:^|\/)api-proxy\/?$/.test(publicApi)) {
      required.push("API_ORIGIN");
    }
    const missing = required.filter((name) => !process.env[name]?.trim());
    if (missing.length > 0) {
      throw new Error(`Web cannot start. Missing required environment variables: ${missing.join(", ")}`);
    }
  }

  return nextConfig;
}
