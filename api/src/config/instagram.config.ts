// Instagram (Meta Graph API) settings. Every value here is optional: with no
// Meta app provisioned the module binds its stubs instead, so local dev and the
// test suites never need real credentials. `configured` is the single flag the
// rest of the integration reads to decide which world it is in.

function readOptional(value?: string) {
  const trimmed = value?.trim();

  return trimmed ? trimmed : undefined;
}

function parsePositiveInt(value: string | undefined, fallback: number) {
  const parsed = Number(value);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBoolean(value: string | undefined, fallback: boolean) {
  const normalised = value?.trim().toLowerCase();

  if (normalised === "true" || normalised === "1") {
    return true;
  }

  if (normalised === "false" || normalised === "0") {
    return false;
  }

  return fallback;
}

// AES-256 needs exactly 32 bytes. A short key is a configuration mistake that
// would otherwise surface as a crash on the first connect, so it is rejected
// here and reported as "not configured" — which keeps the stub bound rather
// than half-enabling an integration that cannot store a token.
export function parseEncryptionKey(value?: string): Buffer | undefined {
  const encoded = readOptional(value);

  if (!encoded) {
    return undefined;
  }

  const key = Buffer.from(encoded, "base64");

  return key.length === 32 ? key : undefined;
}

export default () => {
  // Where the browser reaches this api — the same derivation auth.config.ts
  // uses, because the Instagram redirect uri has to survive the same
  // /api-proxy prefix the Google one does.
  const publicUrl = (
    readOptional(process.env.API_PUBLIC_URL) ??
    readOptional(process.env.BETTER_AUTH_URL) ??
    "http://localhost:3001"
  ).replace(/\/$/, "");

  const appId = readOptional(process.env.INSTAGRAM_APP_ID);
  const appSecret = readOptional(process.env.INSTAGRAM_APP_SECRET);
  const tokenKey = parseEncryptionKey(process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY);

  return {
    instagram: {
      appId,
      appSecret,
      tokenKey,
      tokenKeyId: readOptional(process.env.INSTAGRAM_TOKEN_KEY_ID) ?? "v1",
      // All three are required together. Any one missing keeps the stubs bound:
      // an app id with no key could authorise a user and then fail to store the
      // token it was granted, which is worse than not offering the flow.
      configured: Boolean(appId && appSecret && tokenKey),
      graphBaseUrl:
        readOptional(process.env.INSTAGRAM_GRAPH_BASE_URL) ??
        "https://graph.instagram.com",
      oauthBaseUrl:
        readOptional(process.env.INSTAGRAM_OAUTH_BASE_URL) ??
        "https://www.instagram.com",
      tokenExchangeUrl:
        readOptional(process.env.INSTAGRAM_TOKEN_EXCHANGE_URL) ??
        "https://api.instagram.com/oauth/access_token",
      redirectUri: `${publicUrl}/instagram/oauth/callback`,
      httpTimeoutMs: parsePositiveInt(process.env.INSTAGRAM_HTTP_TIMEOUT_MS, 10_000),
      // How long a minted OAuth `state` stays usable. Long enough to log into
      // Instagram, short enough that a leaked redirect is not a standing key.
      oauthStateTtlMs: parsePositiveInt(
        process.env.INSTAGRAM_OAUTH_STATE_TTL_MS,
        10 * 60_000,
      ),
      deletionSlaDays: parsePositiveInt(process.env.INSTAGRAM_DELETION_SLA_DAYS, 7),
      dailyPull: {
        enabled: parseBoolean(process.env.INSTAGRAM_DAILY_PULL_ENABLED, false),
        pollMs: parsePositiveInt(process.env.INSTAGRAM_DAILY_PULL_POLL_MS, 60_000),
      },
    },
  };
};
