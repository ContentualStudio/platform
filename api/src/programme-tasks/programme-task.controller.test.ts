import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import { ProgrammeTaskController } from "./programme-task.controller";

const user: AuthenticatedUser = {
  id: "user-1",
  email: "creator@example.com",
  image: null,
  name: "Creator",
  onboardingCompleted: true,
};

test("the normal task list route resolves content from the authenticated user", async () => {
  let received: AuthenticatedUser | undefined;
  const service = {
    listTasks: async (candidate: AuthenticatedUser) => {
      received = candidate;
      return [{ id: "assigned-task" }];
    },
  };
  const controller = new ProgrammeTaskController(
    service as never,
  );

  const result = await controller.list(user);

  assert.equal(received, user);
  assert.deepEqual(result, [{ id: "assigned-task" }]);
});
