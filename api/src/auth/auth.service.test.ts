import * as assert from "node:assert/strict";
import { test } from "node:test";
import { Request as ExpressRequest } from "express";
import { AuthService } from "./auth.service";

test("Better Auth requests retain the configured public proxy path", () => {
  const config = {
    get(key: string) {
      return key === "auth.baseUrl"
        ? "https://web.example.com/api-proxy/api/auth"
        : undefined;
    },
  };
  const service = new AuthService(config as never, {} as never);
  const request = {
    body: undefined,
    get: (name: string) => (name === "host" ? "api.example.com" : undefined),
    headers: { host: "api.example.com" },
    method: "GET",
    originalUrl: "/api/auth/callback/google?code=oauth-code",
    protocol: "https",
    url: "/callback/google?code=oauth-code",
  } as unknown as ExpressRequest;

  const webRequest = (
    service as unknown as {
      webRequestFromExpress(request: ExpressRequest): Request;
    }
  ).webRequestFromExpress(request);

  assert.equal(
    webRequest.url,
    "https://web.example.com/api-proxy/api/auth/callback/google?code=oauth-code",
  );
});
