import assert from "node:assert/strict";
import test from "node:test";
import type { Field } from "payload";

import { Lessons } from "./Lessons";

test("replaces the single PDF template with ordered media attachments", () => {
  const attachments = Lessons.fields.find(
    (candidate): candidate is Extract<Field, { name: string }> =>
      "name" in candidate && candidate.name === "attachments",
  );

  assert.ok(attachments);
  assert.equal(attachments.type, "relationship");
  assert.equal(attachments.relationTo, "media");
  assert.equal(attachments.hasMany, true);
  assert.equal(
    Lessons.fields.some(
      (candidate) => "name" in candidate && candidate.name === "pdfTemplate",
    ),
    false,
  );
});
