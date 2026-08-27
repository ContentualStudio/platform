"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  stage2AnswersSchema,
  type ChallengeSetupStatus,
  type Stage2PartialAnswers,
} from "@/schemas/challenge-setup.schema";
import { ChallengeSetupServiceError } from "@/services/challenge-setup.service";
import {
  stage2Steps,
  useChallengeSetupStore,
  type Stage2FieldName,
  type Stage2FormState,
} from "@/stores/challenge-setup-store";
import { resolveStage2Back } from "@/components/challenge-setup/flow-navigation";
import {
  useCompleteStage2Mutation,
  useSaveStage2StepMutation,
} from "./use-challenge-setup-mutations";

// The DB value may be null (never answered) or stale against the current enum
// (an option renamed/removed since it was saved) — only hydrate a field when
// it still validates against today's schema.
function parseIfValid<T>(field: Stage2FieldName, raw: unknown): T | undefined {
  if (raw == null) {
    return undefined;
  }

  const result = stage2AnswersSchema.shape[field].safeParse(raw);
  return result.success ? (result.data as T) : undefined;
}

// Answered fields are always a contiguous prefix (you can't advance past a
// step without a valid answer, and going back never clears a later step), so
// the resume point is the first field that doesn't validate.
function findResumeIndex(answers: Stage2FormState): number {
  const index = stage2Steps.findIndex(
    (field) =>
      !isStage2FieldValid(field, answers),
  );

  return index === -1 ? stage2Steps.length - 1 : index;
}

function isStage2FieldValid(
  field: Stage2FieldName,
  answers: Stage2FormState,
): boolean {
  if (field === "primaryPlatform") {
    const platforms = answers.platforms;
    const primary = answers.primaryPlatform;

    // The schema defaults omitted legacy single-platform values to null for
    // server compatibility. The UI still requires a concrete choice here so
    // two-platform users cannot advance with an implicit primary.
    return (
      Array.isArray(platforms) &&
      platforms.length > 0 &&
      typeof primary === "string" &&
      platforms.includes(primary)
    );
  }

  return stage2AnswersSchema.shape[field].safeParse(answers[field]).success;
}

interface UseChallengeSetupFlowArgs {
  initialStatus: ChallengeSetupStatus;
  onComplete: (status: ChallengeSetupStatus) => void;
}

export function useChallengeSetupFlow({
  initialStatus,
  onComplete,
}: UseChallengeSetupFlowArgs) {
  const router = useRouter();
  const stepIndex = useChallengeSetupStore((state) => state.stepIndex);
  const answers = useChallengeSetupStore((state) => state.answers);
  const submitError = useChallengeSetupStore((state) => state.submitError);
  const goToStep = useChallengeSetupStore((state) => state.goToStep);
  const nextStep = useChallengeSetupStore((state) => state.next);
  const setAnswer = useChallengeSetupStore((state) => state.setAnswer);
  const setSubmitError = useChallengeSetupStore(
    (state) => state.setSubmitError,
  );
  const hydrate = useChallengeSetupStore((state) => state.hydrate);
  const saveMutation = useSaveStage2StepMutation();
  const completeMutation = useCompleteStage2Mutation();

  const hydrated = React.useRef(false);
  React.useEffect(() => {
    if (hydrated.current) {
      return;
    }

    hydrated.current = true;
    const source = initialStatus.answers;
    const hydratedAnswers: Stage2FormState = {
      platforms: parseIfValid("platforms", source.platforms),
      primaryPlatform:
        parseIfValid("primaryPlatform", source.primaryPlatform) ??
        (source.platforms?.length === 1
          ? parseIfValid("primaryPlatform", source.platforms[0])
          : undefined),
      postingGoal: parseIfValid("postingGoal", source.postingGoal),
      weeklyCommitment: parseIfValid(
        "weeklyCommitment",
        source.weeklyCommitment,
      ),
      availableDays: parseIfValid("availableDays", source.availableDays),
      sawTestimonial:
        parseIfValid("sawTestimonial", source.sawTestimonial) ?? true,
      nicheDefined: parseIfValid("nicheDefined", source.nicheDefined),
      contentType: parseIfValid("contentType", source.contentType),
      followerRange: parseIfValid("followerRange", source.followerRange),
      instagramConnected: parseIfValid(
        "instagramConnected",
        source.instagramConnected,
      ),
      milestone: source.milestone ?? "",
    };

    hydrate(hydratedAnswers, findResumeIndex(hydratedAnswers));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const field = stage2Steps[stepIndex];
  const isLastStep = stepIndex === stage2Steps.length - 1;
  const isFirstStep = stepIndex === 0;

  const isFieldValid = React.useCallback(
    (name: Stage2FieldName) => isStage2FieldValid(name, answers),
    [answers],
  );

  const canContinue = isLastStep
    ? stage2AnswersSchema.safeParse({
        ...answers,
        primaryPlatform: answers.primaryPlatform ?? null,
        instagramConnected: answers.instagramConnected ?? false,
        milestone: answers.milestone ?? "",
      }).success
    : isFieldValid(field);

  // Saves just the current step's answer so progress survives an abandoned
  // session. Only the final action calls the completion/matching Server Action.
  // `override` lets a step that sets-then-advances in one tick
  // (Connect Instagram) pass its fresh value directly, sidestepping the stale
  // store closure.
  const continueFlow = React.useCallback(
    async (override?: Partial<Record<Stage2FieldName, unknown>>) => {
      const hasOverride = Boolean(override && field in override);
      if (!hasOverride && !canContinue) {
        return;
      }

      const value = hasOverride ? override![field] : answers[field];

      try {
        await saveMutation.mutateAsync({
          [field]: value,
        } as Stage2PartialAnswers);

        if (isLastStep) {
          const completedStatus = await completeMutation.mutateAsync();
          onComplete(completedStatus);
          return;
        }

        nextStep();
      } catch (error) {
        setSubmitError(
          error instanceof ChallengeSetupServiceError
            ? error.message
            : "Something went wrong saving your answer. Please try again.",
        );
      }
    },
    [
      answers,
      canContinue,
      field,
      isLastStep,
      completeMutation,
      nextStep,
      onComplete,
      saveMutation,
      setSubmitError,
    ],
  );

  const back = React.useCallback(async () => {
    if (isFieldValid(field)) {
      try {
        await saveMutation.mutateAsync({
          [field]: answers[field],
        } as Stage2PartialAnswers);
      } catch (error) {
        setSubmitError(
          error instanceof ChallengeSetupServiceError
            ? error.message
            : "Something went wrong saving your answer. Please try again.",
        );
        return;
      }
    }

    const target = resolveStage2Back(stepIndex);
    if ("destination" in target) {
      router.push("/dashboard");
      return;
    }
    goToStep(target.stepIndex);
  }, [
    answers,
    field,
    goToStep,
    isFieldValid,
    router,
    saveMutation,
    setSubmitError,
    stepIndex,
  ]);

  const fieldValidation = stage2AnswersSchema.shape[field].safeParse(
    answers[field],
  );

  return {
    answers,
    back,
    canContinue,
    continueFlow,
    field,
    goToStep,
    isFirstStep,
    isLastStep,
    fieldError: fieldValidation.success
      ? ""
      : answers[field] == null
        ? "Choose an answer to continue."
        : (fieldValidation.error.issues[0]?.message ??
          "Choose an answer to continue."),
    isSubmitting: saveMutation.isPending || completeMutation.isPending,
    setAnswer,
    stepIndex,
    submitError,
    totalSteps: stage2Steps.length,
  };
}
