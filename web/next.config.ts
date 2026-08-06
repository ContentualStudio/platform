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
  // Serve the api under the web origin so Better Auth's session cookie is
  // first-party. Deployed, the two services sit on sibling `*.up.railway.app`
  // hosts: `.up.railway.app` is a public suffix, so a cookie set by the api
  // host can never be shared with the web host, and neither `cookies()` on the
  // server nor a `credentials: "include"` fetch in the browser would carry it.
  // Everything auth-related — OAuth state, the callback, the session — has to
  // travel through this path. Unset `API_ORIGIN` locally: both dev servers run
  // on `localhost`, which is already same-site.
  async rewrites() {
    const target = process.env.API_ORIGIN?.replace(/\/$/, "");

    if (!target) {
      return [];
    }

    return [{ destination: `${target}/:path*`, source: "/api-proxy/:path*" }];
  },
};

export default nextConfig;
