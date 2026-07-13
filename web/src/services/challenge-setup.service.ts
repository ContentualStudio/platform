import { apiFetch } from "@/lib/api-client";
import {
  challengeSetupStatusSchema,
  programmeSchema,
  stage2PartialAnswersSchema,
  type ChallengeSetupStatus,
  type Programme,
  type Stage2PartialAnswers,
} from "@/schemas/challenge-setup.schema";

export class ChallengeSetupServiceError extends Error {
  constructor(
    message: string,
    readonly code = "CHALLENGE_SETUP_REQUEST_FAILED",
  ) {
    super(message);
    this.name = "ChallengeSetupServiceError";
  }
}

async function request(path: string, init?: RequestInit) {
  const { response, rawPayload } = await apiFetch(path, init);

  if (!response.ok) {
    const payload = rawPayload as { code?: string; message?: string };
    throw new ChallengeSetupServiceError(
      payload.message ?? payload.code ?? "Challenge setup request failed.",
      payload.code ?? "CHALLENGE_SETUP_REQUEST_FAILED",
    );
  }

  return rawPayload;
}

export async function getChallengeSetupStatus(): Promise<ChallengeSetupStatus> {
  const payload = await request("/challenge-setup/me");
  return challengeSetupStatusSchema.parse(payload);
}

export async function saveStage2Partial(
  input: Stage2PartialAnswers,
): Promise<ChallengeSetupStatus> {
  const body = stage2PartialAnswersSchema.parse(input);
  const payload = await request("/challenge-setup/stage2", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return challengeSetupStatusSchema.parse(payload);
}

// Authored content for the Welcome Page. Separate from status so the page can
// hang its loading / error+retry states off this fetch specifically.
export async function getWelcomeContent(): Promise<Programme> {
  const payload = await request("/challenge-setup/welcome");
  return programmeSchema.parse(payload);
}

export async function beginProgramme(): Promise<ChallengeSetupStatus> {
  const payload = await request("/challenge-setup/begin", { method: "POST" });
  return challengeSetupStatusSchema.parse(payload);
}
