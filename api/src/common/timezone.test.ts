import * as assert from "node:assert/strict";
import { test } from "node:test";
import { resolveTimezone } from "./timezone";

test("a recognised timezone is kept", () => {
  assert.equal(resolveTimezone("Europe/London"), "Europe/London");
});

test("a missing or unrecognised timezone falls back to UTC", () => {
  assert.equal(resolveTimezone(null), "UTC");
  assert.equal(resolveTimezone(""), "UTC");
  assert.equal(resolveTimezone("Not/AZone"), "UTC");
});
