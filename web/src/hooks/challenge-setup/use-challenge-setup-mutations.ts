"use client";

import { useMutation } from "@tanstack/react-query";
import { completeStage2Action } from "@/app/(protected)/challenge-setup/actions";
import {
  beginProgramme,
  ChallengeSetupServiceError,
  saveStage2Partial,
} from "@/services/challenge-setup.service";

export function useSaveStage2StepMutation() {
  return useMutation({
    mutationFn: saveStage2Partial,
  });
}

export function useCompleteStage2Mutation() {
  return useMutation({
    mutationFn: async () => {
      const result = await completeStage2Action();
      if (!result.ok) {
        throw new ChallengeSetupServiceError(result.message, result.code);
      }
      return result.status;
    },
  });
}

export function useBeginProgrammeMutation() {
  return useMutation({
    mutationFn: beginProgramme,
  });
}
