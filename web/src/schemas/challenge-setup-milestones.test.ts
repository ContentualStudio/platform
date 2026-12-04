import assert from "node:assert/strict";
import test from "node:test";
import { programmeSchema } from "./challenge-setup.schema";
const base = { id: "first-take", title: "First Take", description: "", features: [], difficulty: 1, level: "Beginner", durationLabel: "21 tasks", durationDays: 21 };
test("malformed milestones are dropped, not fatal", () => {
  const p = programmeSchema.parse({ ...base, milestones: [{ name: "Good", triggerDay: 8 }, { name: "Bad", triggerDay: "x" }, null] });
  assert.deepEqual(p.milestones?.map((m) => m.name), ["Good"]);
  assert.equal(programmeSchema.parse({ ...base, milestones: "nope" }).milestones, undefined);
});
