import * as assert from "node:assert/strict";
import { test } from "node:test";
import authConfig from "./auth.config";

const originalEnv = { ...process.env };

test.afterEach(() => {
  process.env = { ...originalEnv };
});

test("auth config exposes google oauth settings and web origin", () => {
  process.env.WEB_ORIGIN = "http://localhost:3000";
  process.env.GOOGLE_CLIENT_ID = "google-client-id";
  process.env.GOOGLE_CLIENT_SECRET = "google-client-secret";

  assert.deepEqual(authConfig().auth.google, {
    clientId: "google-client-id",
    clientSecret: "google-client-secret",
  });
  assert.equal(authConfig().auth.webOrigin, "http://localhost:3000");
});
