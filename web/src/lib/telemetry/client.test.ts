import * as assert from "node:assert/strict";
import { test } from "node:test";

// posthog-js drops an event, without sending it, when `before_send` removes a
// property ingestion needs. Run the real SDK so that a drop fails here.
test("the SDK accepts a sanitized browser exception", async (t) => {
  process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test";
  // The SDK's intervals would keep the test process alive.
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  t.mock.method(globalThis, "fetch", async () => new Response("{}"));

  const { default: posthog } = await import("posthog-js");
  const { identifyUser, initTelemetry } = await import("./client");
  // Only after the import: the SDK would otherwise look for a full DOM.
  Object.assign(globalThis, { window: globalThis });
  initTelemetry();
  identifyUser("user-1");

  const sent = posthog.captureException(new Error("private@example.com"), {
    operation: "global-error",
    email: "private@example.com",
  });

  assert.ok(sent, "posthog-js dropped the event");
  assert.equal(sent.properties.token, "phc_test");
  assert.equal(sent.properties.distinct_id, "user-1");
  assert.equal(sent.properties.operation, "global-error");
  assert.doesNotMatch(JSON.stringify(sent), /private@example\.com/);
  for (const name of ["$current_url", "$session_id", "$device_id"]) {
    assert.equal(name in sent.properties, false, name);
  }
});
