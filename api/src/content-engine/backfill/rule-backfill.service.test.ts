import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { EntityManager } from "typeorm";
import {
  conditionSourceTokens,
  dedupeScopeTokens,
  effectTypeTokens,
  eventNameTokens,
  operatorTokens,
} from "@contentual/content-engine-vocabulary";
import type { RuntimeEngineRule } from "../engine-rule";
import type { EngineRuleRepository, RuleLookup } from "../engine-rule.repository";
import type {
  RuleBackfillObservation,
  RuleEvaluationRuleError,
  RuleEvaluationObserver,
} from "../rule-evaluation-observer.port";
import type { RuleFiringOutcome, RuleFiringService } from "../rule-firing.service";
import type { UserAttributeReaderFactory } from "../user-attribute.reader";
import { RuleBackfillService } from "./rule-backfill.service";

function rule(overrides: Partial<RuntimeEngineRule> = {}): RuntimeEngineRule {
  return {
    id: "rule-1",
    key: "streak-badge",
    triggerEvent: eventNameTokens.streakReached,
    conditions: [],
    effectType: effectTypeTokens.awardBadge,
    effectParams: { badgeKey: "streak-badge" },
    dedupeScope: dedupeScopeTokens.oncePerUser,
    ...overrides,
  };
}

function active(overrides: Partial<RuntimeEngineRule> = {}): RuleLookup {
  return {
    found: true,
    active: true,
    parsed: { valid: true, rule: rule(overrides) },
  };
}

interface Harness {
  service: RuleBackfillService;
  fired: string[];
  queries: string[];
  backfills: RuleBackfillObservation[];
  ruleErrors: RuleEvaluationRuleError[];
  readers: number;
}

// `user_streak` rows, since the default rule triggers on streak.reached. The
// real scanner runs against them, so paging and cursors are exercised for real
// and only the database and the firing path are faked.
function harness(options: {
  lookup?: RuleLookup;
  streakUsers?: number;
  outcome?: (userId: string) => RuleFiringOutcome;
  observerThrows?: boolean;
}): Harness {
  const fired: string[] = [];
  const queries: string[] = [];
  const backfills: RuleBackfillObservation[] = [];
  const ruleErrors: RuleEvaluationRuleError[] = [];
  const state = { readers: 0 };

  const users = Array.from({ length: options.streakUsers ?? 0 }, (_, index) => ({
    // Zero-padded so lexical order and numeric order agree — the keyset cursor
    // is a text comparison.
    userId: `user-${String(index).padStart(3, "0")}`,
    currentLength: 5,
    runOrdinal: 1,
  }));

  const entityManager = {
    async query(sql: string, parameters: unknown[]) {
      queries.push(sql);

      const after = String(parameters[0]);
      const limit = Number(parameters[1]);

      return users.filter((row) => row.userId > after).slice(0, limit);
    },
  } as unknown as EntityManager;

  const rules = {
    async findById() {
      return options.lookup ?? active();
    },
  } as unknown as EngineRuleRepository;

  const userAttributes = {
    forEvaluation() {
      state.readers += 1;
      return { async read() { return null; } };
    },
  } as unknown as UserAttributeReaderFactory;

  const firing = {
    async fire(_rule: RuntimeEngineRule, event: { userId: string }) {
      const outcome = options.outcome?.(event.userId) ?? {
        outcome: "fired" as const,
        qualified: true as const,
      };

      if (outcome.outcome === "fired") {
        fired.push(event.userId);
      }

      return outcome;
    },
  } as unknown as RuleFiringService;

  const observer: RuleEvaluationObserver = {
    async record() {
      throw new Error("a backfill never reports an evaluation");
    },
    async recordRuleError(input) {
      if (options.observerThrows) throw new Error("posthog down");
      ruleErrors.push(input);
    },
    async recordBackfill(summary) {
      if (options.observerThrows) throw new Error("posthog down");
      backfills.push(summary);
    },
  };

  return {
    service: new RuleBackfillService(
      entityManager,
      rules,
      userAttributes,
      firing,
      observer,
    ),
    fired,
    queries,
    backfills,
    ruleErrors,
    get readers() {
      return state.readers;
    },
  };
}

const noPause = { pauseMs: 0 } as const;

test("a rule nobody mirrored is refused, not treated as a rule with no users", async () => {
  const h = harness({ lookup: { found: false } });

  const result = await h.service.run("rule-1", noPause);

  assert.deepEqual(result, {
    started: false,
    refusal: { reason: "rule_not_found" },
  });
  assert.deepEqual(h.backfills, []);
});

// The two are collapsed by a naive `WHERE active = true` lookup, and they need
// different answers: one is a typo, the other is "switch it on first".
test("an inactive rule is refused distinctly from a missing one", async () => {
  const h = harness({ lookup: { found: true, active: false } });

  const result = await h.service.run("rule-1", noPause);

  assert.deepEqual(result, {
    started: false,
    refusal: { reason: "rule_inactive" },
  });
  assert.deepEqual(h.fired, []);
});

test("a rule whose mirrored row does not parse is refused with the reason", async () => {
  const h = harness({
    lookup: {
      found: true,
      active: true,
      parsed: { valid: false, ruleId: "rule-1", reason: "conditions is not an array" },
    },
  });

  const result = await h.service.run("rule-1", noPause);

  assert.equal(result.started, false);
  assert.deepEqual(result.refusal, {
    reason: "rule_invalid",
    detail: "conditions is not an array",
  });
});

// The alternative is answering the condition against a placeholder, which would
// fire effects on a value nobody can defend.
test("a rule conditioning on a value current state cannot recover is refused", async () => {
  const h = harness({
    lookup: active({
      triggerEvent: eventNameTokens.levelChanged,
      conditions: [
        {
          source: conditionSourceTokens.event,
          field: "previousLevel",
          operator: operatorTokens.eq,
          value: "Silver",
        },
      ],
    }),
    streakUsers: 3,
  });

  const result = await h.service.run("rule-1", noPause);

  assert.equal(result.started, false);
  assert.equal(result.refusal.reason, "unreconstructible_condition");
  assert.match(result.refusal.detail ?? "", /previousLevel/);
  assert.deepEqual(h.fired, []);
});

test("the same field on a family that does store it is backfilled normally", async () => {
  const h = harness({
    lookup: active({
      triggerEvent: eventNameTokens.levelChanged,
      conditions: [
        {
          source: conditionSourceTokens.event,
          field: "newLevel",
          operator: operatorTokens.eq,
          value: "Silver",
        },
      ],
    }),
  });

  const result = await h.service.run("rule-1", noPause);

  assert.equal(result.started, true);
});

test("every candidate across every page reaches the firing path", async () => {
  const h = harness({ streakUsers: 7 });

  const result = await h.service.run("rule-1", { ...noPause, pageSize: 3 });

  assert.equal(result.started, true);
  assert.equal(h.fired.length, 7);
  assert.equal(result.summary.scanned, 7);
  assert.equal(result.summary.fired, 7);
  // Three full pages of 3, 3, 1 — the last is short, which ends the scan
  // without an extra empty query.
  assert.equal(h.queries.length, 3);
});

test("scanned accounts for every candidate: fired plus skipped plus failed", async () => {
  const h = harness({
    streakUsers: 6,
    outcome: (userId) => {
      if (userId.endsWith("0")) {
        return { outcome: "skipped", reason: "already_fired", qualified: true };
      }
      if (userId.endsWith("1")) {
        return {
          outcome: "failed",
          stage: "effect",
          error: "badge missing",
          retryable: true,
          qualified: true,
        };
      }
      return { outcome: "fired", qualified: true };
    },
  });

  const result = await h.service.run("rule-1", noPause);

  assert.equal(result.started, true);
  const { scanned, fired, skipped, failed } = result.summary;
  assert.equal(scanned, 6);
  assert.equal(fired + skipped + failed, scanned);
  assert.deepEqual(result.summary.skippedReasons, { already_fired: 1 });
});

// This is the idempotency claim, stated in the summary an operator reads: a
// second run does no work because the ledger already holds every key.
test("a re-run over already-fired users reports skips rather than firings", async () => {
  const h = harness({
    streakUsers: 4,
    outcome: () => ({
      outcome: "skipped",
      reason: "already_fired",
      qualified: true,
    }),
  });

  const result = await h.service.run("rule-1", noPause);

  assert.equal(result.started, true);
  assert.deepEqual(h.fired, []);
  assert.deepEqual(result.summary.skippedReasons, { already_fired: 4 });
  assert.equal(result.summary.fired, 0);
});

test("a failing candidate is reported per-rule and does not stop the run", async () => {
  const h = harness({
    streakUsers: 3,
    outcome: (userId) =>
      userId === "user-001"
        ? {
            outcome: "failed",
            stage: "effect",
            error: "target unavailable",
            retryable: true,
            qualified: true,
          }
        : { outcome: "fired", qualified: true },
  });

  const result = await h.service.run("rule-1", noPause);

  assert.equal(result.started, true);
  assert.deepEqual(h.fired, ["user-000", "user-002"]);
  assert.deepEqual(result.summary.failures, [
    { userId: "user-001", stage: "effect", error: "target unavailable" },
  ]);
  assert.equal(h.ruleErrors.length, 1);
  assert.equal(h.ruleErrors[0].ruleId, "rule-1");
});

test("the candidate limit stops the run and says so", async () => {
  const h = harness({ streakUsers: 10 });

  const result = await h.service.run("rule-1", {
    ...noPause,
    pageSize: 4,
    maxCandidates: 5,
  });

  assert.equal(result.started, true);
  assert.equal(result.summary.scanned, 5);
  assert.equal(result.summary.stoppedBecause, "candidate_limit");
  assert.equal(h.fired.length, 5);
});

test("a dry run reports the reach without firing anything", async () => {
  const h = harness({ streakUsers: 5 });

  const result = await h.service.run("rule-1", { ...noPause, dryRun: true });

  assert.equal(result.started, true);
  assert.equal(result.summary.scanned, 5);
  assert.equal(result.summary.fired, 0);
  assert.equal(result.summary.stoppedBecause, "dry_run");
  assert.deepEqual(h.fired, []);
  // Not even a reader is minted: nothing about the user is read, so nothing
  // about the user is cached.
  assert.equal(h.readers, 0);
});

// A shared reader would hold one attribute row per user for the whole run —
// the user table, in memory, in a long-lived process.
test("each candidate gets its own attribute reader", async () => {
  const h = harness({ streakUsers: 4 });

  await h.service.run("rule-1", noPause);

  assert.equal(h.readers, 4);
});

test("the run is reported to observability once, with its counts", async () => {
  const h = harness({ streakUsers: 3 });

  await h.service.run("rule-1", noPause);

  assert.equal(h.backfills.length, 1);
  assert.deepEqual(h.backfills[0], {
    ruleId: "rule-1",
    eventName: eventNameTokens.streakReached,
    scanned: 3,
    fired: 3,
    skipped: 0,
    failed: 0,
    skippedReasons: {},
    stoppedBecause: "exhausted",
  });
});

// An analytics outage must not turn into a failed rollout — the rollout is the
// part with side effects, and it already happened.
test("an observer that throws does not fail the run", async () => {
  const h = harness({
    streakUsers: 3,
    observerThrows: true,
    outcome: (userId) =>
      userId === "user-001"
        ? {
            outcome: "failed",
            stage: "effect",
            error: "boom",
            retryable: true,
            qualified: true,
          }
        : { outcome: "fired", qualified: true },
  });

  // Both observation points throw here: the per-rule error inside the loop and
  // the summary at the end.
  const result = await h.service.run("rule-1", noPause);

  assert.equal(result.started, true);
  assert.equal(result.summary.fired, 2);
  assert.equal(result.summary.failed, 1);
});
