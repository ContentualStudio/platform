import * as assert from "node:assert/strict";
import { test } from "node:test";
import { errorProperties } from "./error-properties";

test("keeps deployment tags and bundle coordinates without copying personal data", () => {
  const marker = "private@example.invalid";
  const result = errorProperties({
    email: marker,
    $current_url: `https://example.invalid/?email=${marker}`,
    $device_id: marker,
    $session_id: marker,
    $exception_list: [{
      type: marker,
      value: marker,
      stacktrace: {
        frames: [{
          filename: `https://example.invalid/_next/static/chunks/page.js?email=${marker}`,
          lineno: 1,
          colno: 24,
          vars: { email: marker },
          context_line: marker,
          function: marker,
          chunk_id: "9caf92e8-c3f9-4d1f-a8e5-0937e5aa60fe",
        }],
      },
    }],
  }, "staging", "user-1");

  const encoded = JSON.stringify(result);
  assert.ok(!encoded.includes(marker));
  assert.ok(!encoded.includes("$session_id"));
  assert.ok(!encoded.includes("$device_id"));
  assert.ok(encoded.includes("/_next/static/chunks/page.js"));
  assert.ok(encoded.includes('"function":"?"'));
  assert.ok(encoded.includes("9caf92e8-c3f9-4d1f-a8e5-0937e5aa60fe"));
  assert.equal(result.distinct_id, "user-1");
  assert.equal(result.environment, "staging");
  assert.equal(result.service, "web");
  assert.equal(result.$geoip_disable, true);
  assert.equal(result.$process_person_profile, false);
});
