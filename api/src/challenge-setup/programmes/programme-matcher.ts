import { Injectable } from "@nestjs/common";
import { programmeMatchingConfig } from "./programme-matching.config";
import type {
  ProgrammeMatchInput,
  ProgrammeMatchResult,
} from "./programme-matching.types";

// The seam the challenge-setup service depends on. Matching stays a pure
// function of the two validated onboarding stages: no database, no content
// lookup, no clock. Resolving the selected slug against published content is
// the caller's job, which is what lets assignment fail closed without the
// matcher knowing anything about Payload.
@Injectable()
export class ProgrammeMatcher {
  match(input: ProgrammeMatchInput): ProgrammeMatchResult {
    return matchProgramme(input);
  }
}

export function matchProgramme(
  input: ProgrammeMatchInput,
): ProgrammeMatchResult {
  return programmeMatchingConfig.evaluate(input);
}
