type Properties = Record<string, unknown>;

function record(value: unknown): Properties {
  return value !== null && typeof value === "object" ? value as Properties : {};
}

// Keep only application bundle/source coordinates. Runtime URLs, local home
// directories, frame variables and source context can contain personal data.
function safeFrame(input: unknown): Properties | null {
  const frame = record(input);
  const filename = typeof frame.filename === "string" ? frame.filename : "";
  const path = filename.match(/(?:^|\/)((?:_next\/static\/chunks|\.next\/(?:server|static)\/chunks|src)\/[A-Za-z0-9_./~[@\]()+-]+\.[cm]?[jt]sx?)(?:\?[^\s#]*)?(?:#[^\s]*)?$/)?.[1];
  if (!path || path.split("/").includes("..") || typeof frame.lineno !== "number") {
    return null;
  }

  return {
    filename: `/${path}`,
    // PostHog rejects the whole stack without this field. "?" is the SDK's own
    // placeholder; the source map supplies the real name.
    function: "?",
    lineno: frame.lineno,
    colno: typeof frame.colno === "number" ? frame.colno : undefined,
    platform: frame.platform === "node:javascript" ? "node:javascript" : "web:javascript",
    in_app: true,
    chunk_id: typeof frame.chunk_id === "string" && /^[a-f0-9-]{16,64}$/i.test(frame.chunk_id)
      ? frame.chunk_id
      : undefined,
  };
}

export function errorProperties(
  properties: Properties,
  environment: string,
  userId?: string,
): Properties {
  const list: unknown[] = Array.isArray(properties.$exception_list) ? properties.$exception_list : [];
  return {
    distinct_id: userId ?? "web-anonymous",
    $process_person_profile: false,
    $geoip_disable: true,
    $ip: null,
    service: "web",
    environment,
    operation: properties.operation,
    source: properties.source,
    route: properties.route,
    method: properties.method,
    digest: typeof properties.digest === "string" && /^\d{1,24}$/.test(properties.digest)
      ? properties.digest
      : undefined,
    $exception_list: list.map((item) => {
      const frames = record(record(item).stacktrace).frames;
      return {
        type: "Error",
        value: "Unexpected web error",
        stacktrace: {
          type: "raw",
          frames: (Array.isArray(frames) ? frames : []).map(safeFrame).filter(Boolean),
        },
      };
    }),
  };
}
