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

  // Copied, then frozen: a caller mutating the array it passed in must not be
  // able to re-order matching for users who are already being assigned.
  const branches = Object.freeze([...config.branches]);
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
  });
}

function result(leaf: DecisionLeaf, version: string): ProgrammeMatchResult {
  return {
    programmeSlug: leaf.programmeSlug,
    algorithmVersion: version,
    leafId: leaf.leafId,
  };
}
