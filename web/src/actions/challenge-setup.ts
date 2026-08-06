"use server";

import { cookies } from "next/headers";
import { serverApiBaseUrl } from "@/lib/api-client";
import {
  challengeSetupStatusSchema,
  type ChallengeSetupStatus,
} from "@/schemas/challenge-setup.schema";

export type CompleteStage2ActionResult =
  | { ok: true; status: ChallengeSetupStatus }
  | { ok: false; code: string; message: string };

export async function completeStage2Action(): Promise<CompleteStage2ActionResult> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  try {
    const response = await fetch(`${serverApiBaseUrl}/challenge-setup/complete`, {
      method: "POST",
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
      cache: "no-store",
    });
    const payload = (await response.json()) as {
      code?: string;
      message?: string;
    };

    if (!response.ok) {
      return {
        ok: false,
        code: payload.code ?? "STAGE2_MATCH_FAILED",
        message:
          payload.message ??
          "We couldn't match your programme. Please try again.",
      };
    }

    return { ok: true, status: challengeSetupStatusSchema.parse(payload) };
  } catch {
    return {
      ok: false,
      code: "STAGE2_MATCH_FAILED",
      message:
        "We couldn't match your programme. Your answers are saved; try again.",
    };
  }
}
