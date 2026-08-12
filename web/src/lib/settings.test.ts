import * as assert from "node:assert/strict";
import { test } from "node:test";
import { parseSettingsSection, settingsSections } from "./settings";

test("settingsSections preserves the design handoff order", () => {
  assert.deepEqual(
    settingsSections.map((section) => section.slug),
    ["journey", "profile", "linked", "notifications", "account"],
  );
});

test("parseSettingsSection accepts a supported section", () => {
  assert.equal(parseSettingsSection("journey"), "journey");
});

test("parseSettingsSection rejects an unsupported section", () => {
  assert.equal(parseSettingsSection("security"), null);
  assert.equal(parseSettingsSection(undefined), null);
});
