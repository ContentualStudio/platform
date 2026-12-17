import { Injectable, Logger } from "@nestjs/common";
import { PostHogClientProvider } from "./posthog-client.provider";

/**
 * Where an unexpected failure happened, in terms a diagnosis can start from.
 *
 * Deliberately a fixed, narrow shape rather than a free-form bag. Anything not
 * named here — headers, cookies, request bodies, query strings — is not sent,
 * because request data is exactly where credentials and personal data live and
 * an analytics pipeline is the wrong place for either.
 */
export interface ErrorContext {
  /** The operation that failed, e.g. `ProfileController.saveStage1`. */
  readonly operation: string;
  /** Route template where available, so errors group by route rather than by id. */
  readonly route?: string;
  readonly method?: string;
  readonly statusCode?: number;
  /** The authenticated user, when the failure happened inside a session. */
  readonly userId?: string;
}

// A failure with no session behind it still has to land somewhere. PostHog
// requires a distinct id, and bucketing anonymous failures under one operational
// identity keeps them findable instead of scattering them across invented ids
// that resolve to no person.
export const ANONYMOUS_ERROR_DISTINCT_ID = "server-anonymous";

/**
 * Reports unexpected failures to PostHog, and swallows its own failures.
 *
 * Best-effort for the same reason the product-analytics path is: this runs on the
 * error path, and an error reporter that threw would replace a diagnosable
 * failure with an undiagnosable one.
 *
 * Geoip resolution is suppressed with `$ip: null`. Server-side capture would
 * otherwise be geolocated from the api's own address, which is both personal
 * data this product does not need and, being the server's location, actively
 * misleading.
 */
@Injectable()
export class PostHogErrorTracking {
  private readonly logger = new Logger(PostHogErrorTracking.name);

  constructor(private readonly posthog: PostHogClientProvider) {}

  captureException(error: unknown, context: ErrorContext): void {
    const client = this.posthog.client;

    if (!client) {
      return;
    }

    try {
      const diagnostic = new Error("Unexpected API error");
      const root = process.cwd() + "/";
      const frames = error instanceof Error ? error.stack?.split("\n").slice(1) ?? [] : [];
      diagnostic.stack = [
        "Error: Unexpected API error",
        ...frames.flatMap((line) => {
          const rootIndex = line.lastIndexOf(root);
          if (rootIndex < 0 || !line.trimStart().startsWith("at ")) return [];

          const location = line.slice(rootIndex + root.length);
          const match = location.match(/^((?:src|dist)\/[\w./-]+\.[cm]?[jt]s):(\d+):(\d+)\)?$/);
          return match && !match[1].split("/").includes("..")
            ? [`    at /api/${match[1]}:${match[2]}:${match[3]}`]
            : [];
        }),
      ].join("\n");

      client.captureException(diagnostic, context.userId ?? ANONYMOUS_ERROR_DISTINCT_ID, {
        operation: context.operation,
        route: context.route,
        method: context.method,
        statusCode: context.statusCode,
        service: "api",
        environment: process.env.ERROR_REPORTING_ENVIRONMENT ?? process.env.RAILWAY_ENVIRONMENT_NAME ?? "local",
        $geoip_disable: true,
        $process_person_profile: false,
        $ip: null,
      });
    } catch (captureError) {
      this.logger.warn(
        `PostHog exception capture failed for ${context.operation}: ${String(captureError)}`,
      );
    }
  }
}
