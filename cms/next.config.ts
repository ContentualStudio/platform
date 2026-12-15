import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_SERVER } from "next/constants";

const nextConfig = withPayload({});

export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_SERVER) {
    const required = ["DATABASE_URL", "PAYLOAD_SECRET"];
    if (phase === PHASE_PRODUCTION_SERVER) {
      required.push(
        "APP_MIRROR_DATABASE_URL",
        "PAYLOAD_PUBLIC_SERVER_URL",
        "AWS_S3_BUCKET_NAME",
        "AWS_S3_CDN_BASE_URL",
        "AWS_ACCESS_KEY_ID",
        "AWS_SECRET_ACCESS_KEY",
      );
    }
    const missing = required.filter((name) => !process.env[name]?.trim());
    if (missing.length > 0) {
      throw new Error(`CMS cannot start. Missing required environment variables: ${missing.join(", ")}`);
    }
  }

  return nextConfig;
}
