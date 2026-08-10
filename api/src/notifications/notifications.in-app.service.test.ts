import * as assert from "node:assert/strict";
import { test } from "node:test";
import { NotificationsService } from "./notifications.service";

type Row = {
  id: string;
  userId: string;
  notificationType: string | null;
  title: string;
  message: string;
  actionUrl: string | null;
  dedupeKey: string;
  createdAt: Date;
  readAt: Date | null;
  dismissedAt: Date | null;
};

function createHarness(options: { optedOut?: boolean } = {}) {
  const rows: Row[] = [];
  const lockCalls: string[] = [];
  const publisher = {
    events: [] as Array<{ userId: string; event: Record<string, unknown> }>,
    async enqueue(
      _manager: unknown,
      userId: string,
      event: Record<string, unknown>,
    ) {
      publisher.events.push({ userId, event });
    },
  };
  const preferenceRows = options.optedOut
    ? [
        {
          userId: "user-1",
          notificationType: "badge_earned",
          channel: "in_app",
          optedOut: true,
        },
      ]
    : [];

  const preferenceRepository = {
    find: async () => preferenceRows,
  };

  const repository = {
    find: async (options: Record<string, unknown>) => {
      const where = options.where as {
        userId?: string;
        dismissedAt?: unknown;
      };
      let result = rows.filter((row) => row.userId === where.userId);
      if (where.dismissedAt !== undefined) {
        result = result.filter((row) => row.dismissedAt === null);
      }
      result.sort(
        (left, right) =>
          right.createdAt.getTime() - left.createdAt.getTime() ||
          right.id.localeCompare(left.id),
      );
      const take = options.take as number | undefined;
      return take === undefined ? result : result.slice(0, take);
    },
    count: async (options: Record<string, unknown>) => {
      const where = options.where as {
        userId?: string;
        dismissedAt?: unknown;
        readAt?: unknown;
      };
      return rows.filter(
        (row) =>
          row.userId === where.userId &&
          where.dismissedAt !== undefined
            ? row.dismissedAt === null &&
              (where.readAt === undefined ? true : row.readAt === null)
            : true,
      ).length;
    },
    findOne: async (options: Record<string, unknown>) => {
      const where = options.where as {
        id?: string;
        userId?: string;
        dismissedAt?: unknown;
      };
      return rows.find(
        (row) =>
          row.id === where.id &&
          row.userId === where.userId &&
          (where.dismissedAt === undefined || row.dismissedAt === null),
      ) ?? null;
    },
    update: async (
      criteria: { id: string; userId: string },
      values: Partial<Row>,
    ) => {
      const row = rows.find(
        (candidate) =>
          candidate.id === criteria.id && candidate.userId === criteria.userId,
      );
      if (row) Object.assign(row, values);
    },
  };

  const manager = {
    query: async (sql: string, parameters: unknown[] = []) => {
      if (sql.includes("pg_advisory_xact_lock")) {
        lockCalls.push(String(parameters[0]));
        return [];
      }

      if (sql.includes("INSERT INTO \"in_app_notification\"")) {
        const [userId, notificationType, title, message, actionUrl, dedupeKey] =
          parameters as [string, string | null, string, string, string | null, string];
        if (rows.some((row) => row.userId === userId && row.dedupeKey === dedupeKey)) {
          return [];
        }
        const row: Row = {
          id: String(rows.length + 1),
          userId,
          notificationType,
          title,
          message,
          actionUrl,
          dedupeKey,
          createdAt: new Date(Date.now() + rows.length),
          readAt: null,
          dismissedAt: null,
        };
        rows.push(row);
        return [row];
      }

      return [];
    },
    find: async () => preferenceRows,
    getRepository: () => repository,
  };

  const dataSource = {
    transaction: async (work: (manager: unknown) => Promise<unknown>) =>
      work(manager),
  };

  const service = new (NotificationsService as unknown as new (...args: unknown[]) => NotificationsService)(
    preferenceRepository,
    repository,
    dataSource,
    publisher,
  );

  return { lockCalls, manager, publisher, rows, service };
}

const input = {
  userId: "user-1",
  notificationType: "badge_earned" as const,
  title: "Badge earned",
  message: "You unlocked First Post.",
  actionUrl: "/achievements",
  dedupeKey: "engine:rule-1:event-1",
};

test("createInAppNotification skips a typed item when in-app is opted out", async () => {
  const harness = createHarness({ optedOut: true });

  const result = await harness.service.createInAppNotification(
    harness.manager as never,
    input,
  );

  assert.equal(result, null);
  assert.equal(harness.rows.length, 0);
  assert.equal(harness.publisher.events.length, 0);
});

test("createInAppNotification returns null on a dedupe conflict before recounting or publishing", async () => {
  const harness = createHarness();

  const first = await harness.service.createInAppNotification(harness.manager as never, input);
  const eventCountAfterFirst = harness.publisher.events.length;
  const replay = await harness.service.createInAppNotification(harness.manager as never, input);

  assert.equal(first?.id, "1");
  assert.equal(replay, null);
  assert.equal(harness.rows.length, 1);
  assert.equal(harness.publisher.events.length, eventCountAfterFirst);
  assert.deepEqual(harness.lockCalls, ["user-1", "user-1"]);
});

test("list preserves the authoritative unread total beyond the visible page", async () => {
  const harness = createHarness();
  for (let index = 0; index < 75; index += 1) {
    harness.rows.push({
      id: String(index + 1),
      userId: "user-1",
      notificationType: "badge_earned",
      title: `Badge ${index}`,
      message: "Description",
      actionUrl: null,
      dedupeKey: `seed:${index}`,
      createdAt: new Date(2026, 0, index + 1),
      readAt: null,
      dismissedAt: null,
    });
  }

  const result = await harness.service.listInAppNotifications("user-1", 50);

  assert.equal(result.notifications.length, 50);
  assert.equal(result.unreadCount, 75);
});

test("mutations serialize per-user and reject cross-user rows", async () => {
  const harness = createHarness();
  harness.rows.push({
    id: "n1",
    userId: "user-1",
    notificationType: "badge_earned",
    title: "Badge",
    message: "Description",
    actionUrl: null,
    dedupeKey: "seed:n1",
    createdAt: new Date(),
    readAt: null,
    dismissedAt: null,
  });

  const read = await harness.service.markInAppNotificationRead("user-1", "n1");
  assert.equal(read.notification.read, true);
  assert.ok(harness.lockCalls.includes("user-1"));
  assert.equal(
    harness.publisher.events[harness.publisher.events.length - 1]?.event.type,
    "notification.updated",
  );

  await assert.rejects(
    () => harness.service.markInAppNotificationRead("another-user", "n1"),
    /not found/i,
  );
});
