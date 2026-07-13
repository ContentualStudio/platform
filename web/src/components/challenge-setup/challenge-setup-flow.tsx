"use client";

import { ArrowRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { SingleSelectStep } from "@/components/onboarding/single-select-step";
import { useChallengeSetupFlow } from "@/hooks/challenge-setup/use-challenge-setup-flow";
import { cn } from "@/lib/utils";
import {
  contentTypeOptions,
  followerRangeOptions,
  nicheOptions,
  platformOptions,
  postingGoalOptions,
  type ChallengeSetupStatus,
} from "@/schemas/challenge-setup.schema";
import { ConnectInstagramStep } from "./connect-instagram-step";
import { MilestoneStep } from "./milestone-step";
import { MultiSelectStep } from "./multi-select-step";
import { NumberStepperStep } from "./number-stepper-step";

interface ChallengeSetupFlowProps {
  initialStatus: ChallengeSetupStatus;
  onComplete: (status: ChallengeSetupStatus) => void;
}

export function ChallengeSetupFlow({
  initialStatus,
  onComplete,
}: ChallengeSetupFlowProps) {
  const flow = useChallengeSetupFlow({ initialStatus, onComplete });

  // The Connect Instagram step drives its own advance (Connect / Skip) rather
  // than the shared Continue button.
  const isConnectStep = flow.field === "instagramConnected";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[840px] flex-col justify-start px-6 pt-24 pb-16 md:pt-32">
      <div className="mb-10 flex w-full gap-1.5">
        {Array.from({ length: flow.totalSteps }).map((_, index) => (
          <div
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              index < flow.stepIndex
                ? "bg-accent"
                : index === flow.stepIndex
                  ? "bg-accent/50"
                  : "bg-border",
            )}
            key={index}
          />
        ))}
      </div>

      <div className="auth-screen-enter" key={flow.stepIndex}>
        {renderStep(flow)}
      </div>

      {flow.submitError ? (
        <p className="mb-4 text-sm text-destructive">{flow.submitError}</p>
      ) : null}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            aria-label={
              flow.isFirstStep ? "Back to dashboard" : "Previous question"
            }
            className="flex size-9 items-center justify-center rounded-full border border-foreground bg-background transition-colors hover:bg-surface"
            disabled={flow.isSubmitting}
            onClick={() => void flow.back()}
            type="button"
          >
            <ChevronLeft className="size-5" />
          </button>
          <span className="text-sm font-medium text-muted">
            {flow.stepIndex + 1} / {flow.totalSteps}
          </span>
        </div>

        {!isConnectStep ? (
          <Button
            disabled={!flow.canContinue || flow.isSubmitting}
            onClick={() => void flow.continueFlow()}
          >
            {flow.isSubmitting ? <Spinner data-icon="inline-start" /> : null}
            <span>{flow.isLastStep ? "Finish & Match Me" : "Continue"}</span>
            {!flow.isSubmitting ? <ArrowRight className="size-4" /> : null}
          </Button>
        ) : null}
      </div>
      {!flow.canContinue && !isConnectStep ? (
        <p className="mt-3 text-right text-sm text-destructive" role="alert">
          {flow.fieldError}
        </p>
      ) : null}
    </div>
  );
}

function renderStep(flow: ReturnType<typeof useChallengeSetupFlow>) {
  switch (flow.field) {
    case "platforms":
      return (
        <MultiSelectStep
          heading="Which platform(s) do you focus on?"
          onChange={(value) => flow.setAnswer("platforms", value)}
          options={platformOptions}
          value={flow.answers.platforms}
        />
      );
    case "postingGoal":
      return (
        <SingleSelectStep
          heading="How often do you want to post?"
          onChange={(value) => flow.setAnswer("postingGoal", value)}
          options={postingGoalOptions}
          value={flow.answers.postingGoal}
        />
      );
    case "weeklyCommitment":
      return (
        <NumberStepperStep
          heading="How many days per week can you realistically commit?"
          onChange={(value) => flow.setAnswer("weeklyCommitment", value)}
          value={flow.answers.weeklyCommitment}
        />
      );
    case "nicheDefined":
      return (
        <SingleSelectStep
          heading="Have you defined your niche?"
          onChange={(value) => flow.setAnswer("nicheDefined", value)}
          options={nicheOptions}
          value={flow.answers.nicheDefined}
        />
      );
    case "contentType":
      return (
        <SingleSelectStep
          heading="What's your primary content type?"
          onChange={(value) => flow.setAnswer("contentType", value)}
          options={contentTypeOptions}
          value={flow.answers.contentType}
        />
      );
    case "followerRange":
      return (
        <SingleSelectStep
          heading="Approximately how many followers do you have?"
          onChange={(value) => flow.setAnswer("followerRange", value)}
          options={followerRangeOptions}
          value={flow.answers.followerRange}
        />
      );
    case "instagramConnected":
      return (
        <ConnectInstagramStep
          onConnect={() => {
            flow.setAnswer("instagramConnected", true);
            void flow.continueFlow({ instagramConnected: true });
          }}
          onSkip={() => {
            flow.setAnswer("instagramConnected", false);
            void flow.continueFlow({ instagramConnected: false });
          }}
          value={flow.answers.instagramConnected}
        />
      );
    case "milestone":
      return (
        <MilestoneStep
          onChange={(value) => flow.setAnswer("milestone", value)}
          value={flow.answers.milestone ?? ""}
        />
      );
    default:
      return null;
  }
}
