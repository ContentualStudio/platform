import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { DataSource, EntityManager } from "typeorm";
import {
  dedupeScopeTokens,
  effectTypeTokens,
  eventNameTokens,
  type EffectType,
} from "@contentual/content-engine-vocabulary";
import type { ContentEvent } from "../content-event";
import type { EffectDispatchInput } from "../effect-dispatcher.port";
import type { FiringLedgerService } from "../firing-ledger.service";
import { ContentEngineEffectRouter } from "./content-engine-effect.dispatcher";
import type { ContentEngineEffectHandler } from "./effect-handler";
import { EffectParameterError } from "./effect-parameters";

function input(effectType: EffectType): EffectDispatchInput {
  return {
    rule: {
      id: "rule-1",
      key: "a-rule",
      triggerEvent: eventNameTokens.taskCompleted,
      conditions: [],
      effectType,
      effectParams: {},
      dedupeScope: dedupeScopeTokens.oncePerUser,
    },
    event: {
      id: "event-1",
      eventName: eventNameTokens.taskCompleted,
      userId: "user-1",
      payload: {
        userId: "user-1",
        programmeId: "programme-1",
        taskId: "task-1",
        contentType: "video",
      },
    } as ContentEvent,
    reservation: {
      fresh: true,
      ledgerId: "ledger-1",
      leaseToken: "lease-1",
      attempt: 1,
    },
  };
}

function build(options: { handlerThrows?: boolean; markThrows?: boolean } = {}) {
  const calls: string[] = [];
  let committed = false;

  const dataSource = {
    async transaction(work: (manager: EntityManager) => Promise<void>) {
      calls.push("begin");
      await work({} as EntityManager);
      calls.push("commit");
      committed = true;
    },
  } as unknown as DataSource;

  const ledger = {
    async markFiredOrThrow() {
      calls.push("markFired");
      if (options.markThrows) {
        throw new Error("stale_reservation");
      }
    },
  } as unknown as FiringLedgerService;

  const handler = (name: string): ContentEngineEffectHandler => ({
    async write() {
      calls.push(`write:${name}`);
      if (options.handlerThrows) {
        throw new Error("write failed");
      }
    },
  });

  const router = new ContentEngineEffectRouter(
    dataSource,
    ledger,
    handler("suggest") as never,
    handler("unlock") as never,
    handler("prompt") as never,
    handler("badge") as never,
    handler("message") as never,
  );

  return { router, calls, wasCommitted: () => committed };
}

const routedEffects: ReadonlyArray<[EffectType, string]> = [
  [effectTypeTokens.suggestProgramme, "write:suggest"],
  [effectTypeTokens.unlockProgramme, "write:unlock"],
  [effectTypeTokens.promptCall, "write:prompt"],
  [effectTypeTokens.awardBadge, "write:badge"],
  [effectTypeTokens.inAppMessage, "write:message"],
];

for (const [effectType, expected] of routedEffects) {
  test(`routes ${effectType} to its handler`, async () => {
    const { router, calls } = build();

    await router.dispatch(input(effectType));

    assert.deepEqual(calls, ["begin", expected, "markFired", "commit"]);
  });
}

test("all five v1 effects have a handler", async () => {
  for (const [effectType] of routedEffects) {
    const { router } = build();
    await assert.doesNotReject(() => router.dispatch(input(effectType)));
  }
});

test("grant_call has no handler and is never executed", async () => {
  const { router, calls, wasCommitted } = build();

  await assert.rejects(
    () => router.dispatch(input(effectTypeTokens.grantCall)),
    EffectParameterError,
  );

  // Rejected before a transaction is even opened, so nothing can be written.
  assert.deepEqual(calls, []);
  assert.equal(wasCommitted(), false);
});

test("the effect write and the ledger completion share one transaction", async () => {
  const { router, calls } = build();

  await router.dispatch(input(effectTypeTokens.awardBadge));

  assert.equal(calls[0], "begin");
  assert.ok(calls.indexOf("write:badge") < calls.indexOf("markFired"));
  assert.equal(calls[calls.length - 1], "commit");
});

test("a refused ledger completion prevents the commit", async () => {
  const { router, wasCommitted } = build({ markThrows: true });

  await assert.rejects(
    () => router.dispatch(input(effectTypeTokens.awardBadge)),
    /stale_reservation/,
  );
  assert.equal(
    wasCommitted(),
    false,
    "the effect must not commit without its fired-mark",
  );
});

test("a failing handler never marks the reservation fired", async () => {
  const { router, calls } = build({ handlerThrows: true });

  await assert.rejects(() => router.dispatch(input(effectTypeTokens.awardBadge)));
  assert.ok(!calls.includes("markFired"));
});
