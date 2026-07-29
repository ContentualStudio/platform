import {
  eventNameTokens,
  followerMilestoneTiers,
  levelNameSchema,
  levelNames,
  type EventName,
  type FollowerMilestoneTier,
  type LevelName,
} from "@contentual/content-engine-vocabulary";
import { taskProgressOutcomes } from "../../programme-tasks/entities/programme-task-progress.entity";
import type { ContentEvent } from "../content-event";
import { contentEventIds } from "../event-ids";
import { returnedRows } from "../returned-rows";
import type { BackfillPage, RuleBackfillScanner } from "./backfill-scanner.port";

// Cursors are opaque to callers and JSON to us. The obvious alternative — a
// ":"-joined string, as event IDs use — would need escaping, because a userId
// or programmeId can hold any text; JSON has that already.
function encodeCursor(values: readonly (string | number)[]): string {
  return JSON.stringify(values);
}

function decodeCursor(cursor: string | null, arity: number): string[] {
  if (cursor === null) {
    // Text comparison starts below every possible value, so an empty-string
    // seed reads as "from the beginning" without a separate first-page query.
    return Array.from({ length: arity }, () => "");
  }

  const parsed: unknown = JSON.parse(cursor);

  if (!Array.isArray(parsed) || parsed.length !== arity) {
    throw new Error(`Malformed backfill cursor: ${cursor}`);
  }

  return parsed.map((value) => String(value));
}

// Bigint keysets start at 0 rather than "": the driver hands bigints back as
// strings, but the column comparison is numeric.
function decodeIdCursor(cursor: string | null): string {
  return cursor === null ? "0" : decodeCursor(cursor, 1)[0];
}

// A short page is the last page. The alternative — one extra query returning
// nothing — doubles the round trips for no information, and this scan is
// deliberately gentle with the database.
function page(
  candidates: readonly ContentEvent[],
  rows: readonly unknown[],
  limit: number,
  cursorOf: () => string,
): BackfillPage {
  return {
    candidates,
    cursor: rows.length < limit ? null : cursorOf(),
  };
}

function integer(value: unknown): number {
  return Number(value);
}

interface UserRow {
  userId: string;
}

/**
 * `programme.completed` — one candidate per completed-programme record.
 *
 * A completion is permanent, so every stored row is still true today. That is
 * what makes this family backfillable at all: nothing here has to guess whether
 * a past fact still holds.
 */
const programmeCompletedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.programmeCompleted,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<UserRow & { programmeId: string; id: string }>(
      await manager.query(
        `SELECT "id", "userId", "programmeId"
           FROM "programme_completion"
          WHERE "id" > $1
          ORDER BY "id"
          LIMIT $2`,
        [decodeIdCursor(cursor), limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.programmeCompleted({
          userId: row.userId,
          programmeId: row.programmeId,
        }),
        eventName: eventNameTokens.programmeCompleted,
        userId: row.userId,
        payload: { userId: row.userId, programmeId: row.programmeId },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].id]),
    );
  },
};

/**
 * `programme.count_reached` — one candidate per user, at their *current* total.
 *
 * Only the total they stand at now, never the totals they passed through. A
 * user on their fifth completion gets one candidate for 5, not five candidates
 * for 1..5: the earlier crossings are history, and this backfill reports state.
 * A rule with a `gte` condition still matches, which is how such rules are
 * written; a rule pinned with `eq` to a total the user has already passed does
 * not, and should not.
 */
const programmeCountReachedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.programmeCountReached,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<UserRow & { count: string }>(
      await manager.query(
        `SELECT "userId", COUNT(*) AS "count"
           FROM "programme_completion"
          WHERE "userId" > $1
          GROUP BY "userId"
          ORDER BY "userId"
          LIMIT $2`,
        [decodeCursor(cursor, 1)[0], limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.programmeCountReached({
          userId: row.userId,
          count: integer(row.count),
        }),
        eventName: eventNameTokens.programmeCountReached,
        userId: row.userId,
        payload: { userId: row.userId, count: integer(row.count) },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].userId]),
    );
  },
};

/**
 * `programme.started` — the programme a user is currently on.
 *
 * `challenge_setup` holds one assignment per user, so a user who started,
 * finished and was reassigned yields a candidate for the assignment they hold
 * now. Their earlier programmes are not reachable from this row and are not
 * reconstructed.
 */
const programmeStartedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.programmeStarted,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<UserRow & { programmeId: string }>(
      await manager.query(
        `SELECT "userId", "assignedProgrammeId" AS "programmeId"
           FROM "challenge_setup"
          WHERE "userId" > $1
            AND "programmeStartedAt" IS NOT NULL
            AND "assignedProgrammeId" IS NOT NULL
          ORDER BY "userId"
          LIMIT $2`,
        [decodeCursor(cursor, 1)[0], limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.programmeStarted({
          userId: row.userId,
          programmeId: row.programmeId,
        }),
        eventName: eventNameTokens.programmeStarted,
        userId: row.userId,
        payload: { userId: row.userId, programmeId: row.programmeId },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].userId]),
    );
  },
};

/**
 * `week.completed` — one candidate per completed-week record. Permanent, like a
 * programme completion.
 */
const weekCompletedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.weekCompleted,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<
      UserRow & { id: string; programmeId: string; weekIndex: number }
    >(
      await manager.query(
        `SELECT "id", "userId", "programmeId", "weekIndex"
           FROM "programme_week_completion"
          WHERE "id" > $1
          ORDER BY "id"
          LIMIT $2`,
        [decodeIdCursor(cursor), limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.weekCompleted({
          userId: row.userId,
          programmeId: row.programmeId,
          weekIndex: integer(row.weekIndex),
        }),
        eventName: eventNameTokens.weekCompleted,
        userId: row.userId,
        payload: {
          userId: row.userId,
          programmeId: row.programmeId,
          weekIndex: integer(row.weekIndex),
        },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].id]),
    );
  },
};

interface TaskProgressRow extends UserRow {
  id: string;
  programmeId: string;
  taskId: string;
  localDate: string;
  contentType: string;
}

// `localDate` is a Postgres `date`; the driver may hand it back as a string or
// a Date depending on the column's parser, and the event ID must be the same
// text the live emitter used either way.
function localDateText(value: unknown): string {
  return value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value);
}

/**
 * `task.completed` — one candidate per completed-task record.
 *
 * The highest-volume family by a wide margin, which is what the page size and
 * the pause between pages exist for. The row itself carries everything the
 * event needs, including the `contentType` a condition is most likely to read.
 */
const taskCompletedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.taskCompleted,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<TaskProgressRow>(
      await manager.query(
        `SELECT "id", "userId", "programmeId", "taskId", "localDate", "contentType"
           FROM "programme_task_progress"
          WHERE "id" > $1 AND "outcome" = $2
          ORDER BY "id"
          LIMIT $3`,
        [decodeIdCursor(cursor), taskProgressOutcomes.completed, limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.taskCompleted({
          userId: row.userId,
          programmeId: row.programmeId,
          taskId: row.taskId,
          localDate: localDateText(row.localDate),
        }),
        eventName: eventNameTokens.taskCompleted,
        userId: row.userId,
        payload: {
          userId: row.userId,
          programmeId: row.programmeId,
          taskId: row.taskId,
          contentType: row.contentType,
        },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].id]),
    );
  },
};

/**
 * `task.skipped` — one candidate per skipped-task record.
 *
 * `consecutiveSkipCount` was a running count at the moment of the skip and is
 * not stored, so it is declared unreconstructible: a rule that reads it is
 * refused rather than answered with the zero this payload carries.
 */
const taskSkippedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.taskSkipped,
  unreconstructibleFields: ["consecutiveSkipCount"],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<TaskProgressRow>(
      await manager.query(
        `SELECT "id", "userId", "programmeId", "taskId", "localDate"
           FROM "programme_task_progress"
          WHERE "id" > $1 AND "outcome" = $2
          ORDER BY "id"
          LIMIT $3`,
        [decodeIdCursor(cursor), taskProgressOutcomes.skipped, limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.taskSkipped({
          userId: row.userId,
          programmeId: row.programmeId,
          taskId: row.taskId,
          localDate: localDateText(row.localDate),
        }),
        eventName: eventNameTokens.taskSkipped,
        userId: row.userId,
        payload: {
          userId: row.userId,
          programmeId: row.programmeId,
          taskId: row.taskId,
          consecutiveSkipCount: 0,
        },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].id]),
    );
  },
};

interface StreakRow extends UserRow {
  currentLength: number;
  runOrdinal: number;
}

/**
 * `streak.reached` — users whose streak is *currently* running, at the length
 * they are on.
 *
 * `brokenAt IS NULL` is the acceptance criterion about facts that are no longer
 * true, expressed as a predicate: a user who reached 30 days and then lapsed is
 * not a user with a 30-day streak, and a badge for it would be wrong today
 * however true it was last month.
 *
 * Only the current length, not every length the run passed through — a 12-day
 * streak yields one candidate, not twelve.
 */
const streakReachedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.streakReached,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<StreakRow>(
      await manager.query(
        `SELECT "userId", "currentLength", "runOrdinal"
           FROM "user_streak"
          WHERE "userId" > $1 AND "brokenAt" IS NULL AND "currentLength" > 0
          ORDER BY "userId"
          LIMIT $2`,
        [decodeCursor(cursor, 1)[0], limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.streakReached({
          userId: row.userId,
          runOrdinal: integer(row.runOrdinal),
          streakLength: integer(row.currentLength),
        }),
        eventName: eventNameTokens.streakReached,
        userId: row.userId,
        payload: { userId: row.userId, streakLength: integer(row.currentLength) },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].userId]),
    );
  },
};

/**
 * `streak.broken` — users whose streak is broken *right now*.
 *
 * The mirror image of the scanner above, and true for the same reason: a
 * lapsed streak is a current state, not a past transition. A user who lapsed
 * and has since started a new run is excluded, because `brokenAt` is cleared
 * when the run rolls over.
 */
const streakBrokenScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.streakBroken,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<StreakRow>(
      await manager.query(
        `SELECT "userId", "currentLength", "runOrdinal"
           FROM "user_streak"
          WHERE "userId" > $1 AND "brokenAt" IS NOT NULL AND "currentLength" > 0
          ORDER BY "userId"
          LIMIT $2`,
        [decodeCursor(cursor, 1)[0], limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.streakBroken({
          userId: row.userId,
          runOrdinal: integer(row.runOrdinal),
        }),
        eventName: eventNameTokens.streakBroken,
        userId: row.userId,
        payload: { userId: row.userId, priorLength: integer(row.currentLength) },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].userId]),
    );
  },
};

/**
 * `streak.resumed` — users whose live run is not their first.
 *
 * "Resumed" reads as a transition, but `runOrdinal > 1` on an unbroken run is a
 * present-tense fact: this user is on a comeback run right now. Earlier
 * resumptions are not reconstructed — only the run they are on.
 */
const streakResumedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.streakResumed,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<StreakRow>(
      await manager.query(
        `SELECT "userId", "runOrdinal"
           FROM "user_streak"
          WHERE "userId" > $1 AND "brokenAt" IS NULL AND "runOrdinal" > 1
          ORDER BY "userId"
          LIMIT $2`,
        [decodeCursor(cursor, 1)[0], limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.streakResumed({
          userId: row.userId,
          runOrdinal: integer(row.runOrdinal),
        }),
        eventName: eventNameTokens.streakResumed,
        userId: row.userId,
        payload: { userId: row.userId },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].userId]),
    );
  },
};

// The level one rung below, for the placeholder `previousLevel`. Never treated
// as a fact — `previousLevel` is declared unreconstructible, so no condition
// may read it — but the payload has to satisfy the vocabulary schema, and a
// value from the real ladder is less likely to be mistaken for signal than an
// invented one.
function levelBelow(level: LevelName): LevelName {
  const index = levelNames.indexOf(level);

  return index > 0 ? levelNames[index - 1] : levelNames[0];
}

/**
 * `level.changed` — the level each user holds now.
 *
 * `user_level` stores the current level and the ordinal of the change that
 * reached it, but never the level it came from, so `previousLevel` cannot be
 * recovered. Rather than fabricate one and let a condition compare against it,
 * the field is declared unreconstructible and rules that read it are refused.
 */
const levelChangedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.levelChanged,
  unreconstructibleFields: ["previousLevel"],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<
      UserRow & { level: string; changeOrdinal: number }
    >(
      await manager.query(
        `SELECT "userId", "level", "changeOrdinal"
           FROM "user_level"
          WHERE "userId" > $1 AND "changeOrdinal" > 0
          ORDER BY "userId"
          LIMIT $2`,
        [decodeCursor(cursor, 1)[0], limit],
      ),
    );

    const candidates: ContentEvent[] = [];

    for (const row of rows) {
      // A level the vocabulary no longer names — a renamed rung, a row written
      // by an older build — is dropped rather than coerced. The alternative is
      // firing a level rule against a level nobody can author a condition for.
      const level = levelNameSchema.safeParse(row.level);

      if (!level.success) {
        continue;
      }

      candidates.push({
        id: contentEventIds.levelChanged({
          userId: row.userId,
          changeOrdinal: integer(row.changeOrdinal),
        }),
        eventName: eventNameTokens.levelChanged,
        userId: row.userId,
        payload: {
          userId: row.userId,
          newLevel: level.data,
          previousLevel: levelBelow(level.data),
        },
      });
    }

    return page(candidates, rows, limit, () =>
      encodeCursor([rows[rows.length - 1].userId]),
    );
  },
};

/**
 * `platform.connected` — connections that are still connected.
 *
 * `disconnectedAt IS NULL` keeps a since-revoked connection out, and the unique
 * index behind that predicate means at most one live connection per user and
 * platform.
 */
const platformConnectedScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.platformConnected,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<
      UserRow & { id: string; platform: string; connectionOrdinal: number }
    >(
      await manager.query(
        `SELECT "id", "userId", "platform", "connectionOrdinal"
           FROM "platform_connection"
          WHERE "id" > $1 AND "disconnectedAt" IS NULL
          ORDER BY "id"
          LIMIT $2`,
        [decodeIdCursor(cursor), limit],
      ),
    );

    return page(
      rows.map((row) => ({
        id: contentEventIds.platformConnected({
          userId: row.userId,
          platform: row.platform,
          connectionOrdinal: integer(row.connectionOrdinal),
        }),
        eventName: eventNameTokens.platformConnected,
        userId: row.userId,
        payload: { userId: row.userId, platform: row.platform },
      })),
      rows,
      limit,
      () => encodeCursor([rows[rows.length - 1].id]),
    );
  },
};

/**
 * `follower.milestone` — every tier the user's latest snapshot clears.
 *
 * One page of *users*, each expanded to up to three candidates, so a page here
 * costs more firing decisions than its limit suggests. Tiers are re-derived
 * from the snapshot rather than read from `follower_milestone`, which is what
 * the ticket asks for and is also the more forgiving source: a milestone row
 * that was never written still gets its rule.
 *
 * `DISTINCT ON` takes the newest snapshot per user. A user tracked on more than
 * one platform therefore reports whichever platform reported most recently —
 * only Instagram writes snapshots today, and a per-platform milestone would
 * need a platform field in the payload, which the vocabulary does not have.
 */
const followerMilestoneScanner: RuleBackfillScanner = {
  eventName: eventNameTokens.followerMilestone,
  unreconstructibleFields: [],

  async scanPage(manager, cursor, limit) {
    const rows = returnedRows<UserRow & { followerCount: number }>(
      await manager.query(
        `SELECT DISTINCT ON ("userId") "userId", "followerCount"
           FROM "follower_snapshot"
          WHERE "userId" > $1
          ORDER BY "userId", "localDate" DESC, "id" DESC
          LIMIT $2`,
        [decodeCursor(cursor, 1)[0], limit],
      ),
    );

    const candidates: ContentEvent[] = [];

    for (const row of rows) {
      const followerCount = integer(row.followerCount);

      for (const tier of followerMilestoneTiers) {
        if (tier > followerCount) {
          continue;
        }

        candidates.push({
          id: contentEventIds.followerMilestone({
            userId: row.userId,
            tier,
          }),
          eventName: eventNameTokens.followerMilestone,
          userId: row.userId,
          payload: {
            userId: row.userId,
            tier: tier as FollowerMilestoneTier,
            followerCount,
          },
        });
      }
    }

    return page(candidates, rows, limit, () =>
      encodeCursor([rows[rows.length - 1].userId]),
    );
  },
};

/**
 * One scanner per event family, keyed by event name.
 *
 * `satisfies Record<EventName, ...>` is the point of the type annotation: a
 * thirteenth event added to the vocabulary breaks this build until somebody
 * decides what its stored state is, rather than silently becoming a family the
 * team cannot roll a rule out to.
 */
export const ruleBackfillScanners = {
  "task.completed": taskCompletedScanner,
  "task.skipped": taskSkippedScanner,
  "programme.started": programmeStartedScanner,
  "programme.completed": programmeCompletedScanner,
  "programme.count_reached": programmeCountReachedScanner,
  "streak.reached": streakReachedScanner,
  "streak.broken": streakBrokenScanner,
  "streak.resumed": streakResumedScanner,
  "week.completed": weekCompletedScanner,
  "level.changed": levelChangedScanner,
  "platform.connected": platformConnectedScanner,
  "follower.milestone": followerMilestoneScanner,
} as const satisfies Record<EventName, RuleBackfillScanner>;

export function backfillScannerFor(eventName: EventName): RuleBackfillScanner {
  return ruleBackfillScanners[eventName];
}
