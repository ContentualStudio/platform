import * as assert from "node:assert/strict";
import { test } from "node:test";
import { coverForProgramme } from "./programme-cover";

test("known programmes use their cover art", () => {
  assert.equal(
    coverForProgramme("15-day-jumpstart"),
    "/brand/15-day-jumpstart-cover.png",
  );
  assert.equal(
    coverForProgramme("30-day-foundation"),
    "/brand/30-day-foundation-cover.png",
  );
});

test("unknown programmes fall back to the shared hero", () => {
  assert.equal(
    coverForProgramme("first-take"),
    "/brand/challenge-hero-bg.jpg",
  );
});
