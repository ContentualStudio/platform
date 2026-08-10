import * as assert from "node:assert/strict";
import { test } from "node:test";
import { parseDemoInAppNotificationArgs } from "./demo-in-app-notification";

test("demo parser requires a user, a type, and a registered notification type", () => {
  assert.throws(
    () => parseDemoInAppNotificationArgs([], {}),
    /DEMO_USER_ID is required/,
  );

  assert.throws(
    () =>
      parseDemoInAppNotificationArgs([], {
        DEMO_USER_ID: "user-1",
      }),
    /--type is required/,
  );

  assert.throws(
    () =>
      parseDemoInAppNotificationArgs(["--type", "instagram"], {
        DEMO_USER_ID: "user-1",
      }),
    /Unsupported notification type: instagram/,
  );

  assert.deepEqual(
    parseDemoInAppNotificationArgs(["--type", "badge_earned"], {
      DEMO_USER_ID: "user-1",
    }),
    {
      userId: "user-1",
      notificationType: "badge_earned",
    },
  );
});
