import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { InAppNotification } from "../schemas/notifications.schema";
import {
  advanceInAppNotificationQueue,
  enqueueInAppNotifications,
  initialInAppNotificationQueueState,
  markInAppNotificationShown,
  removeInAppNotificationFromQueue,
} from "./in-app-notification-queue";

const newest: InAppNotification = {
  id: "newest",
  type: "badge_earned" as const,
  title: "Newest",
  description: "Second message",
  actionUrl: null,
  read: false,
  createdAt: "2026-08-10T10:02:00.000Z",
};
const oldest: InAppNotification = {
  ...newest,
  id: "oldest",
  title: "Oldest",
  createdAt: "2026-08-10T10:01:00.000Z",
};

test("queues unread hydration oldest first and ignores duplicate replay", () => {
  const first = enqueueInAppNotifications(
    initialInAppNotificationQueueState,
    [newest, oldest],
  );
  const replay = enqueueInAppNotifications(first, [oldest, newest]);

  assert.equal(first.active?.id, "oldest");
  assert.deepEqual(first.queued.map((item) => item.id), ["newest"]);
  assert.deepEqual(replay, first);
});

test("shown notifications are not requeued during reconnect hydration", () => {
  const active = enqueueInAppNotifications(
    initialInAppNotificationQueueState,
    [oldest],
  );
  const shown = markInAppNotificationShown(active, "oldest");

  assert.deepEqual(enqueueInAppNotifications(shown, [oldest]), shown);
});

test("advancing and dismissing preserve FIFO order", () => {
  const state = enqueueInAppNotifications(
    initialInAppNotificationQueueState,
    [oldest, newest],
  );
  const next = advanceInAppNotificationQueue(state);
  const dismissed = removeInAppNotificationFromQueue(next, "newest");

  assert.equal(next.active?.id, "newest");
  assert.equal(dismissed.active, null);
});
