import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER } from "next/constants";
import type { NextConfig } from "next";

// The monorepo hoists dependencies to the workspace root, so both file
// tracing and Turbopack's module resolution have to be rooted there.
const workspaceRoot = path.join(__dirname, "..");

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_ERROR_ENVIRONMENT:
      process.env.ERROR_REPORTING_ENVIRONMENT ??
      process.env.RAILWAY_ENVIRONMENT_NAME ??
      "local",
  },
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

  if (phase !== PHASE_PRODUCTION_BUILD) return nextConfig;

  const uploadKey = process.env.POSTHOG_ERROR_TRACKING_TOKEN?.trim();
  const projectId = process.env.POSTHOG_PROJECT_ID?.trim();
  if (!uploadKey && !projectId) return nextConfig;
  if (!uploadKey || !projectId) {
    throw new Error("PostHog source maps require POSTHOG_ERROR_TRACKING_TOKEN and POSTHOG_PROJECT_ID.");
  }

  return {
    ...nextConfig,
    productionBrowserSourceMaps: true,
    compiler: {
      // Process the emitted bundles before Next packages them for deployment.
      async runAfterProductionCompile({ distDir }) {
        try {
          await promisify(execFile)(
            "posthog-cli",
            ["sourcemap", "process", "--directory", distDir, "--project", "contentual-web", "--delete-after"],
            {
              env: {
                ...process.env,
                POSTHOG_CLI_HOST: "https://eu.posthog.com",
                POSTHOG_CLI_TOKEN: uploadKey,
                POSTHOG_CLI_ENV_ID: projectId,
              },
            },
          );
        } catch {
          throw new Error("PostHog source-map processing failed. Check the web build's PostHog settings.");
        }
      },
    },
  };
}
