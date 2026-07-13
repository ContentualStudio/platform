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
  const answers = "stage2" in input ? input.stage2 : input;
  let best: Programme = programmeContent[0];
  let bestScore = -Infinity;

  for (const programme of programmeContent) {
    const score = scoreProgramme(programme, answers);
    if (score > bestScore) {
      bestScore = score;
      best = programme;
    }
  }

  return best;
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
