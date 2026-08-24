import type { ProgrammeMatchResult } from "./programme-matching.types";

// A generic, ordered decision tree. It is deliberately domain-independent:
// it knows nothing about onboarding answers, programmes, Payload, or the
// database, so it can be reasoned about (and tested) purely as "first branch
// whose predicate holds, otherwise the catch-all".
//
// Deliberately absent: scores, weights, confidence, randomization, I/O, and
// logging. Selection must be reproducible from the input and the configuration
// alone — that is what makes a stored `leafId` + `algorithmVersion` a real
// audit record.

export interface DecisionLeaf {
  leafId: string;
  programmeSlug: string;
}

export interface DecisionBranch<TInput> extends DecisionLeaf {
  matches(input: TInput): boolean;
}

export interface DecisionTreeConfig<TInput> {
  version: string;
  // Ordered: earlier branches take precedence over later ones.
  branches: readonly DecisionBranch<TInput>[];
  // Required, never implicit. An unmatched input is not a state this system
  // has — every configuration must name the leaf that answers "everyone else".
  catchAll: DecisionLeaf;
}

export interface DecisionTree<TInput> {
  readonly version: string;
  readonly branches: readonly DecisionBranch<TInput>[];
  readonly catchAll: DecisionLeaf;
  evaluate(input: TInput): ProgrammeMatchResult;
  // Every slug the configuration can return. The pre-deploy verifier uses this
  // to prove each one exists as published content before a release ships.
  reachableSlugs(): string[];
}

export function createDecisionTree<TInput>(
  config: DecisionTreeConfig<TInput>,
): DecisionTree<TInput> {
  // Read off config once: the returned tree must not close over the caller's
  // config object, which would keep the original (unfrozen) branch objects
  // reachable for as long as the tree lives — and the tree is a module-level
  // singleton.
  const version = config.version;

  if (version.trim() === "") {
    throw new Error("A decision tree requires a non-empty version.");
  }

  // Copied, then frozen, one level down: freezing only the array would still
  // let a caller reach through it and swap a branch's `matches`, `leafId` or
  // `programmeSlug` — changing who gets assigned what without changing the
  // algorithm version that claims to describe it. Copies are frozen rather
  // than the caller's own objects, which stay theirs to mutate harmlessly.
  const branches = Object.freeze(
    config.branches.map((branch) => Object.freeze({ ...branch })),
  );
  const catchAll = Object.freeze({ ...config.catchAll });
  const seen = new Set<string>();

  for (const leaf of [...branches, catchAll]) {
    if (leaf.leafId.trim() === "") {
      throw new Error("Every decision tree leaf id must be non-empty.");
    }

    if (leaf.programmeSlug.trim() === "") {
      throw new Error(
        `Leaf "${leaf.leafId}" must name a non-empty programme slug.`,
      );
    }

    if (seen.has(leaf.leafId)) {
      throw new Error(`Duplicate leaf id "${leaf.leafId}" in decision tree.`);
    }

    seen.add(leaf.leafId);
  }

  return Object.freeze({
    version,
    branches,
    catchAll,
    evaluate(input: TInput): ProgrammeMatchResult {
      for (const branch of branches) {
        if (branch.matches(input)) {
          return result(branch, version);
        }
      }

      return result(catchAll, version);
    },
    reachableSlugs(): string[] {
      return [...new Set([...branches, catchAll].map((l) => l.programmeSlug))];
    },
  });
}

function result(leaf: DecisionLeaf, version: string): ProgrammeMatchResult {
  return {
    programmeSlug: leaf.programmeSlug,
    algorithmVersion: version,
    leafId: leaf.leafId,
  };
}
