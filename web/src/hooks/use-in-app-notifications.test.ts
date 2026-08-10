import * as assert from "node:assert/strict";
import { test } from "node:test";
import {
  initialInAppNotificationQueueState,
  markInAppNotificationShown,
} from "../lib/in-app-notification-queue";
import type { InAppNotification } from "../schemas/notifications.schema";
import * as hookModule from "./use-in-app-notifications";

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
const readNotification: InAppNotification = {
  ...newest,
  id: "read-item",
  title: "Read item",
  read: true,
};

test("hydrateInAppNotificationPresentation enqueues only unread rows oldest first", () => {
  const hydrateInAppNotificationPresentation = (
    hookModule as unknown as {
      hydrateInAppNotificationPresentation?: typeof hookModule.useInAppNotifications;
    }
  ).hydrateInAppNotificationPresentation as
    | ((
        state: typeof initialInAppNotificationQueueState,
        response: {
          readonly notifications: readonly InAppNotification[];
          readonly unreadCount: number;
        },
      ) => typeof initialInAppNotificationQueueState)
    | undefined;

  assert.equal(
    typeof hydrateInAppNotificationPresentation,
    "function",
    "hydrateInAppNotificationPresentation should be exposed for focused presentation tests",
  );
  if (typeof hydrateInAppNotificationPresentation !== "function") {
    throw new Error("hydrateInAppNotificationPresentation should be exposed");
  }

  const state = hydrateInAppNotificationPresentation(
    initialInAppNotificationQueueState,
    {
      notifications: [newest, readNotification, oldest],
      unreadCount: 2,
    },
  );

  assert.equal(state.active?.id, "oldest");
  assert.deepEqual(state.queued.map((item) => item.id), ["newest"]);
});

test("hydrateInAppNotificationPresentation replaces stale presentation rows on authoritative reconnect hydrate", () => {
  const hydrateInAppNotificationPresentation = (
    hookModule as unknown as {
      hydrateInAppNotificationPresentation?: typeof hookModule.useInAppNotifications;
    }
  ).hydrateInAppNotificationPresentation as
    | ((
        state: typeof initialInAppNotificationQueueState,
        response: {
          readonly notifications: readonly InAppNotification[];
          readonly unreadCount: number;
        },
      ) => typeof initialInAppNotificationQueueState)
    | undefined;

  assert.equal(
    typeof hydrateInAppNotificationPresentation,
    "function",
    "hydrateInAppNotificationPresentation should be exposed for focused presentation tests",
  );
  if (typeof hydrateInAppNotificationPresentation !== "function") {
    throw new Error("hydrateInAppNotificationPresentation should be exposed");
  }

  const staleActive = { ...oldest, id: "stale-active" };
  const staleQueued = { ...newest, id: "stale-queued" };
  const authoritativeOldest = {
    ...oldest,
    id: "authoritative-oldest",
    createdAt: "2026-08-10T10:03:00.000Z",
  };
  const authoritativeNewest = {
    ...newest,
    id: "authoritative-newest",
    createdAt: "2026-08-10T10:04:00.000Z",
  };

  const state = hydrateInAppNotificationPresentation(
    {
      active: staleActive,
      queued: [staleQueued],
      shownIds: ["already-shown"],
    },
    {
      notifications: [authoritativeNewest, authoritativeOldest],
      unreadCount: 2,
    },
  );

  assert.equal(state.active?.id, "authoritative-oldest");
  assert.deepEqual(state.queued.map((item) => item.id), [
    "authoritative-newest",
  ]);
  assert.deepEqual(state.shownIds, ["already-shown"]);
});

test("hydrateInAppNotificationPresentation includes older pending rows outside the bounded inbox snapshot", () => {
  const hydrateInAppNotificationPresentation = (
    hookModule as unknown as {
      hydrateInAppNotificationPresentation?: typeof hookModule.useInAppNotifications;
    }
  ).hydrateInAppNotificationPresentation as
    | ((
        state: typeof initialInAppNotificationQueueState,
        response: {
          readonly notifications: readonly InAppNotification[];
          readonly unreadCount: number;
        },
        pendingNotifications?: readonly InAppNotification[],
      ) => typeof initialInAppNotificationQueueState)
    | undefined;

  assert.equal(
    typeof hydrateInAppNotificationPresentation,
    "function",
    "hydrateInAppNotificationPresentation should be exposed for focused presentation tests",
  );
  if (typeof hydrateInAppNotificationPresentation !== "function") {
    throw new Error("hydrateInAppNotificationPresentation should be exposed");
  }

  const state = hydrateInAppNotificationPresentation(
    initialInAppNotificationQueueState,
    {
      notifications: [newest],
      unreadCount: 1,
    },
    [{ ...oldest, id: "pending-oldest" }],
  );

  assert.equal(state.active?.id, "pending-oldest");
  assert.deepEqual(state.queued.map((item) => item.id), ["newest"]);
});

test("applyInAppNotificationPresentationEvent shares the created and read-all lifecycle rules", () => {
  const applyInAppNotificationPresentationEvent = (
    hookModule as unknown as {
      applyInAppNotificationPresentationEvent?: typeof hookModule.useInAppNotifications;
    }
  ).applyInAppNotificationPresentationEvent as
    | ((
        state: typeof initialInAppNotificationQueueState,
        event:
          | {
              readonly type: "notification.created";
              readonly notification: InAppNotification;
              readonly unreadCount: number;
            }
          | {
              readonly type: "notifications.read_all";
              readonly unreadCount: 0;
            },
      ) => typeof initialInAppNotificationQueueState)
    | undefined;

  assert.equal(
    typeof applyInAppNotificationPresentationEvent,
    "function",
    "applyInAppNotificationPresentationEvent should be exposed for focused presentation tests",
  );
  if (typeof applyInAppNotificationPresentationEvent !== "function") {
    throw new Error("applyInAppNotificationPresentationEvent should be exposed");
  }

  const shown = markInAppNotificationShown(
    {
      active: oldest,
      queued: [newest],
      shownIds: [],
    },
    "oldest",
  );

  const afterCreate = applyInAppNotificationPresentationEvent(shown, {
    type: "notification.created",
    notification: { ...newest, id: "created-during-gap" },
    unreadCount: 2,
  });
  const afterReadAll = applyInAppNotificationPresentationEvent(afterCreate, {
    type: "notifications.read_all",
    unreadCount: 0,
  });

  assert.equal(afterCreate.active?.id, "oldest");
  assert.deepEqual(afterCreate.queued.map((item) => item.id), [
    "newest",
    "created-during-gap",
  ]);
  assert.equal(afterReadAll.active?.id, "oldest");
  assert.deepEqual(afterReadAll.queued, []);
});

test("drainPendingInAppNotifications follows nextCursor to null and rejects repeated cursors", async () => {
  const drainPendingInAppNotifications = (
    hookModule as unknown as {
      drainPendingInAppNotifications?: typeof hookModule.useInAppNotifications;
    }
  ).drainPendingInAppNotifications as
    | ((
        fetchPage: (cursor?: string) => Promise<{
          readonly notifications: readonly InAppNotification[];
          readonly nextCursor: string | null;
        }>,
      ) => Promise<readonly InAppNotification[]>)
    | undefined;

  assert.equal(
    typeof drainPendingInAppNotifications,
    "function",
    "drainPendingInAppNotifications should be exposed for focused recovery tests",
  );
  if (typeof drainPendingInAppNotifications !== "function") {
    throw new Error("drainPendingInAppNotifications should be exposed");
  }

  const calls: Array<string | undefined> = [];
  const drained = await drainPendingInAppNotifications(async (cursor) => {
    calls.push(cursor);
    if (cursor === undefined) {
      return {
        notifications: [oldest],
        nextCursor: "cursor-1",
      };
    }

    return {
      notifications: [newest],
      nextCursor: null,
    };
  });

  assert.deepEqual(calls, [undefined, "cursor-1"]);
  assert.deepEqual(drained.map((item) => item.id), ["oldest", "newest"]);

  await assert.rejects(
    () =>
      drainPendingInAppNotifications(async () => ({
        notifications: [],
        nextCursor: "cursor-repeat",
      })),
    /cursor/i,
  );
});
