import type { Stage1AnswersInput } from "../../profile/profile.schemas";
import type { Stage2AnswersInput } from "../challenge-setup.schemas";

// The matcher's input is the pair of *narrowed* onboarding answers. Nullable
// database columns are never passed here: the service parses both stages
// against their Zod schemas first, so the accepted values stay owned by those
// schemas instead of being restated as string unions inside matching.
export interface ProgrammeMatchInput {
  stage1: Stage1AnswersInput;
  stage2: Stage2AnswersInput;
}

// What matching commits to. The slug is the durable assignment; the version
// and leaf are the audit trail that makes a past assignment explainable after
// the tree has moved on.
export interface ProgrammeMatchResult {
  programmeSlug: string;
  algorithmVersion: string;
  leafId: string;
}
