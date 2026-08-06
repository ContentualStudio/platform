import * as assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import contentEngineObservabilityConfig from "./content-engine-observability.config";

const KEYS = ["POSTHOG_API_KEY", "POSTHOG_HOST"] as const;
const original = new Map(KEYS.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of KEYS) {
    const value = original.get(key);

    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

function load(env: Partial<Record<(typeof KEYS)[number], string>>) {
  for (const key of KEYS) {
    delete process.env[key];
  }

  for (const [key, value] of Object.entries(env)) {
    process.env[key] = value;
  }

  return contentEngineObservabilityConfig().contentEngineObservability;
}

test("a configured key enables capture", () => {
  const config = load({ POSTHOG_API_KEY: "phc_test" });

  assert.equal(config.posthog.enabled, true);
  assert.equal(config.posthog.apiKey, "phc_test");
});

test("an absent key disables capture without erroring", () => {
  const config = load({});

  assert.equal(config.posthog.enabled, false);
  assert.equal(config.posthog.apiKey, undefined);
});

test("a blank key disables capture", () => {
  const config = load({ POSTHOG_API_KEY: "   " });

  assert.equal(config.posthog.enabled, false);
  assert.equal(config.posthog.apiKey, undefined);
});

test("the host defaults to PostHog US cloud", () => {
  const config = load({ POSTHOG_API_KEY: "phc_test" });

  assert.equal(config.posthog.host, "https://us.i.posthog.com");
});

test("a configured host overrides the default", () => {
  const config = load({
    POSTHOG_API_KEY: "phc_test",
    POSTHOG_HOST: "https://eu.i.posthog.com",
  });

  assert.equal(config.posthog.host, "https://eu.i.posthog.com");
});
