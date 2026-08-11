import * as assert from "node:assert/strict";
import { test } from "node:test";
import { parseNotificationPreferencesActionResponse } from "../lib/notification-preference-actions";

const responsePayload = {
  preferences: [
    {
      type: "daily_task_notice",
      label: "Daily task notice",
      description: "Reminder when your daily challenge is ready.",
      channels: [
        {
          channel: "email",
          label: "Email",
          optedOut: false,
          defaultOptedOut: false,
        },
      ],
    },
  ],
};

test("preference action parser returns only validated preference data on success", () => {
  assert.deepEqual(
    parseNotificationPreferencesActionResponse(
      new Response(null, { status: 200 }),
      responsePayload,
      "We couldn't load your notification preferences.",
    ),
    { ok: true, preferences: responsePayload.preferences },
  );
});

test("preference action parser normalizes API errors for retryable UI state", () => {
  assert.deepEqual(
    parseNotificationPreferencesActionResponse(
      new Response(null, { status: 400 }),
      {
        code: "INVALID_NOTIFICATION_PREFERENCE",
        message: "The notification preference is invalid.",
      },
      "We couldn't save your notification preference.",
    ),
    {
      ok: false,
      code: "INVALID_NOTIFICATION_PREFERENCE",
      message: "The notification preference is invalid.",
    },
  );
});

test("preference action parser rejects malformed successful responses", () => {
  assert.deepEqual(
    parseNotificationPreferencesActionResponse(
      new Response(null, { status: 200 }),
      { preferences: "not-an-array" },
      "We couldn't load your notification preferences.",
    ),
    {
      ok: false,
      code: "INVALID_NOTIFICATION_RESPONSE",
      message: "We couldn't load your notification preferences.",
    },
  );
});
