import path from "path";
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
  // Cache Components: nothing renders at request time unless it sits inside a
  // <Suspense> boundary, so every route ships a prerendered shell. Partial
  // prefetching then loads that shell on link hover for instant navigation.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Runs the React Compiler inside Turbopack instead of Babel.
    turbopackRustReactCompiler: true,
  },
};

export default nextConfig;
