import * as assert from "node:assert/strict";
import { test } from "node:test";
import { eventNameTokens } from "@contentual/content-engine-vocabulary";
import type { AuthenticatedUser } from "../auth/guards/session.guard";
import {
  createTransactionHarness,
  fakeDispatcher,
  fakeEmitter,
  queryRouter,
} from "../content-engine/testing/content-event-fakes";
import type {
  FetchInstagramAccountInput,
  InstagramGraphAccount,
} from "./instagram-graph.port";
import { InstagramService } from "./instagram.service";

const user: AuthenticatedUser = {
  id: "user-1",
  email: "creator@example.com",
  image: null,
  name: "Creator",
  onboardingCompleted: true,
};

interface FakeDbOptions {
  connectionInserted?: boolean; // false models the partial-unique gate already holding a live row
  connectionOrdinal?: number;
  disconnectAffected?: boolean;
  hasLiveConnection?: boolean;
  milestoneRows?: number[]; // tiers the milestone gate reports as newly reached
}

function fakeGraph(followerCount: number) {
  const calls: FetchInstagramAccountInput[] = [];
  return {
    calls,
    fetchAccount: async (
      input: FetchInstagramAccountInput,
    ): Promise<InstagramGraphAccount> => {
      calls.push(input);
      return {
        externalAccountId: `stub:${input.credential}`,
        username: input.credential,
        followerCount,
      };
    },
  };
}

function buildFakeDb(options: FakeDbOptions = {}) {
  const query = queryRouter([
    {
      match: (sql) => sql.includes('INSERT INTO "platform_connection"'),
      handle: () =>
        options.connectionInserted === false
          ? [[], 0]
          : [{ connectionOrdinal: options.connectionOrdinal ?? 1 }],
    },
    {
      match: (sql) => sql.includes('UPDATE "platform_connection"'),
      handle: () => (options.disconnectAffected === false ? [[], 0] : [{ id: "row-1" }]),
    },
    {
      match: (sql) => sql.includes("SELECT 1"),
      handle: () => (options.hasLiveConnection === false ? [] : [{ "?column?": 1 }]),
    },
    {
      match: (sql) => sql.includes('INSERT INTO "follower_snapshot"'),
      handle: () => [[], 1],
    },
    {
      match: (sql) => sql.includes('INSERT INTO "follower_milestone"'),
      handle: () => (options.milestoneRows ?? []).map((tier) => ({ tier })),
    },
  ]);

  // InstagramService queries both through its own transaction's manager and,
  // for disconnect()/the live-connection check, directly on the DataSource —
  // both read from the same fake DB, so both are bound to the same query fn.
  const harness = createTransactionHarness({ query, findOneBy: async () => null });
  const dataSource = { ...harness.dataSource, query };

  return { dataSource, isTransactionOpen: harness.isTransactionOpen };
}

function buildService(dbOptions: FakeDbOptions, followerCount: number) {
  const db = buildFakeDb(dbOptions);
  const emitter = fakeEmitter();
  const dispatcher = fakeDispatcher({ isTransactionOpen: db.isTransactionOpen });
  const graph = fakeGraph(followerCount);

  const service = new InstagramService(
    db.dataSource as never,
    emitter as never,
    dispatcher as never,
    graph as never,
  );

  return { service, emitter, dispatcher, graph };
}

test("connecting with a follower count under every tier emits only platform.connected", async () => {
  const { service, emitter, dispatcher } = buildService({}, 42);

  const result = await service.connect(user, "handle");

  assert.equal(result.connected, true);
  assert.deepEqual(
    emitter.emitted.map((event) => event.eventName),
    [eventNameTokens.platformConnected],
  );
  assert.deepEqual(emitter.emitted[0]?.payload, {
    userId: "user-1",
    platform: "instagram",
  });
  assert.equal(dispatcher.sawOpenTransaction, false);
});

test("connecting with a follower count already past a tier also emits follower.milestone in the same commit", async () => {
  const { service, emitter } = buildService({ milestoneRows: [100] }, 250);

  const result = await service.connect(user, "handle");

  assert.equal(result.connected, true);
  assert.deepEqual(
    emitter.emitted.map((event) => event.eventName),
    [eventNameTokens.platformConnected, eventNameTokens.followerMilestone],
  );
  assert.deepEqual(emitter.emitted[1]?.payload, {
    userId: "user-1",
    tier: 100,
    followerCount: 250,
  });
});

test("losing the connection gate emits no platform.connected", async () => {
  const { service, emitter } = buildService({ connectionInserted: false }, 42);

  const result = await service.connect(user, "handle");

  assert.equal(result.connected, false);
  assert.deepEqual(
    emitter.emitted.map((event) => event.eventName),
    [],
  );
});

// A connect() call against an already-live connection is how a follower
// count gets refreshed by re-tapping "Connect Instagram" — it must not be a
// silent no-op just because there is nothing new to connect.
test("connecting while already connected still refreshes followers", async () => {
  const { service, emitter } = buildService(
    { connectionInserted: false, milestoneRows: [100] },
    250,
  );

  const result = await service.connect(user, "handle:250");

  assert.equal(result.connected, false, "no new connection was made");
  assert.deepEqual(
    emitter.emitted.map((event) => event.eventName),
    [eventNameTokens.followerMilestone],
  );
});

test("a reconnect uses the new connectionOrdinal in its stable ID", async () => {
  const { service, emitter } = buildService({ connectionOrdinal: 2 }, 0);

  await service.connect(user, "handle");

  assert.equal(
    emitter.emitted[0]?.eventId,
    `${eventNameTokens.platformConnected}:user-1:instagram:2`,
  );
});

test("disconnect reports whether a live connection was actually closed", async () => {
  const connected = buildService({ disconnectAffected: true }, 0);
  assert.deepEqual(await connected.service.disconnect(user), { disconnected: true });

  const alreadyGone = buildService({ disconnectAffected: false }, 0);
  assert.deepEqual(await alreadyGone.service.disconnect(user), {
    disconnected: false,
  });
});

test("syncing followers without a live connection throws PLATFORM_NOT_CONNECTED", async () => {
  const { service } = buildService({ hasLiveConnection: false }, 12000);

  await assert.rejects(
    () => service.syncFollowers(user, "handle"),
    /PLATFORM_NOT_CONNECTED|Connect Instagram/,
  );
});

test("a large jump emits every newly crossed tier ascending, and a re-sync emits none", async () => {
  const { service, emitter } = buildService(
    { hasLiveConnection: true, milestoneRows: [100, 1000, 10000] },
    12000,
  );

  const result = await service.syncFollowers(user, "handle");

  assert.deepEqual(result.reachedTiers, [100, 1000, 10000]);
  assert.deepEqual(
    emitter.emitted.map((event) => event.eventId),
    [
      `${eventNameTokens.followerMilestone}:user-1:100`,
      `${eventNameTokens.followerMilestone}:user-1:1000`,
      `${eventNameTokens.followerMilestone}:user-1:10000`,
    ],
  );

  const reSync = buildService({ hasLiveConnection: true, milestoneRows: [] }, 12000);
  const reSyncResult = await reSync.service.syncFollowers(user, "handle");
  assert.deepEqual(reSyncResult.reachedTiers, []);
  assert.deepEqual(reSync.emitter.emitted, []);
});
