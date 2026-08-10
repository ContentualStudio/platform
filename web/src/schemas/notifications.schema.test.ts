import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  notificationPreferenceUpdateSchema,
  notificationPreferencesResponseSchema,
} from "./notifications.schema";

const response = {
  preferences: [
    {
      type: "daily_task_notice",
      label: "Daily task notice",
      description: "Reminder when your daily challenge is ready.",
      channels: [
        {
          channel: "in_app",
          label: "In-app",
          optedOut: false,
          defaultOptedOut: false,
        },
        {
          channel: "email",
          label: "Email",
          optedOut: true,
          defaultOptedOut: false,
        },
      ],
    },
  ],
};

test("notification preferences response preserves registry metadata and channel state", () => {
  const parsed = notificationPreferencesResponseSchema.parse(response);

  assert.equal(parsed.preferences[0]?.type, "daily_task_notice");
  assert.equal(parsed.preferences[0]?.channels[1]?.optedOut, true);
});

test("notification preference updates validate the typed channel payload", () => {
  assert.deepEqual(
    notificationPreferenceUpdateSchema.parse({
      notificationType: "daily_task_notice",
      channel: "email",
      optedOut: true,
    }),
    {
      notificationType: "daily_task_notice",
      channel: "email",
      optedOut: true,
    },
  );
});

test("notification preference updates reject an unconfigured channel", () => {
  assert.throws(() =>
    notificationPreferenceUpdateSchema.parse({
      notificationType: "badge_earned",
      channel: "email",
      optedOut: true,
    }),
  );
});
