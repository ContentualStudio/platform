import {
  createDecisionTree,
  type DecisionTree,
} from "./programme-decision-tree";
import type { ProgrammeMatchInput } from "./programme-matching.types";

// The released matching configuration. Changing anything here changes who gets
// assigned what, so it is versioned: a new branch ships under a new version
// string and past assignments stay explainable by the version they were made
// under.
//
// `phase-1-v1` launches with one published programme, so it has no conditional
// branches and one explicit catch-all. That is the product contract, not a
// stub — see docs/product/phase-1-programme-matching-v1.md §1. Future branches
// are inserted *above* the catch-all, which is never removed: it is what
// guarantees there is no unmatched state.
export const PHASE_1_V1 = "phase-1-v1";

export const FIRST_TAKE_SLUG = "first-take";

export const programmeMatchingConfig: DecisionTree<ProgrammeMatchInput> =
  createDecisionTree<ProgrammeMatchInput>({
    version: PHASE_1_V1,
    branches: [],
    catchAll: {
      leafId: "first-take-catch-all",
      programmeSlug: FIRST_TAKE_SLUG,
    },
  });
