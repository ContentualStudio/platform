import { Injectable } from "@nestjs/common";
import type { Stage2AnswersInput } from "../challenge-setup.schemas";
import { programmeContent, type Programme } from "./programme-content";

// Only the signals the matcher scores on — kept loose (plain strings) so it
// can be fed straight from the persisted setup row without re-narrowing.
export interface MatchSignals {
  weeklyCommitment: number;
  followerRange: string;
  nicheDefined: string;
}

export interface CombinedMatchAnswers {
  stage1: {
    userType: string | null;
    region: string | null;
    timezone: string | null;
    platforms: string[] | null;
    experienceLevel: string | null;
    postingFrequency: string | null;
    mainGoal: string | null;
    biggestChallenge: string | null;
  };
  stage2: Stage2AnswersInput;
}

const FIRST_TAKE_ID = "first-take";
const FIRST_TAKE_BEGINNER_LEVEL = "Just getting started (0–3 months)";
const FIRST_TAKE_POSTING_FREQUENCIES = new Set([
  "Rarely",
  "A few times a month",
]);

// Replace this injectable adapter with the Matching integration when it lands.
// Keeping the orchestration dependent on this boundary makes the local matcher
// a deliberate mock instead of coupling completion to the catalogue internals.
@Injectable()
export class ProgrammeMatcher {
  match(answers: CombinedMatchAnswers): Programme {
    return matchProgramme(answers);
  }
}

// Mock matcher: scores each authored programme against the user's Stage 2
// answers and returns the best fit. Owned by [Matching] in production —
// this deterministic scoring stands in until that service exists, and always
// resolves to a programme (jumpstart is the safe floor) so assignment never
// fails.
export function matchProgramme(
  input: MatchSignals | CombinedMatchAnswers,
): Programme {
  if ("stage2" in input && isFirstTakeBeginner(input)) {
    const firstTake = programmeContent.find(
      (programme) => programme.id === FIRST_TAKE_ID,
    );

    if (firstTake) {
      return firstTake;
    }
  }

  const answers = "stage2" in input ? input.stage2 : input;
  let best: Programme = programmeContent[0];
  let bestScore = -Infinity;

  // First Take is selected by the explicit complete-beginner branch above.
  // Excluding it from the legacy score keeps the old three-programme
  // catalogue stable for partial setup answers and experienced users.
  for (const programme of programmeContent.filter(
    (candidate) => candidate.id !== FIRST_TAKE_ID,
  )) {
    const score = scoreProgramme(programme, answers);
    if (score > bestScore) {
      bestScore = score;
      best = programme;
    }
  }

  return best;
}

function isFirstTakeBeginner(input: CombinedMatchAnswers): boolean {
  const { stage1, stage2 } = input;

  return (
    stage1.experienceLevel === FIRST_TAKE_BEGINNER_LEVEL &&
    (stage1.postingFrequency === null ||
      FIRST_TAKE_POSTING_FREQUENCIES.has(stage1.postingFrequency)) &&
    stage2.followerRange === "0–100" &&
    stage2.nicheDefined !== "Yes"
  );
}

function scoreProgramme(programme: Programme, answers: MatchSignals): number {
  const { suitedFor } = programme;
  let score = 0;

  // Never push someone past the pace they said they can keep.
  if (answers.weeklyCommitment <= suitedFor.maxWeeklyCommitment) {
    score += 2;
  } else {
    score -= (answers.weeklyCommitment - suitedFor.maxWeeklyCommitment) * 2;
  }

  if (suitedFor.followerRanges.includes(answers.followerRange)) {
    score += 2;
  }

  if (
    suitedFor.nicheDefined.includes(
      answers.nicheDefined as "Yes" | "Partially" | "Not yet",
    )
  ) {
    score += 1;
  }

  return score;
}
