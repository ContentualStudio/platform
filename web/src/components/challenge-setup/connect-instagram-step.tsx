"use client";

import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ConnectInstagramStepProps {
  onConnect: () => void;
  onSkip: () => void;
  value?: boolean;
}

// Mock for now: both actions just advance the flow (recording the flag via the
// step save). Real Instagram OAuth will replace onConnect later — see the
// TODO(instagram-oauth) in the API controller.
export function ConnectInstagramStep({
  onConnect,
  onSkip,
  value,
}: ConnectInstagramStepProps) {
  return (
    <div className="flex w-full flex-col items-start">
      <h2 className="mb-4 text-2xl font-semibold tracking-tight text-foreground md:text-4xl">
        Connect Your Instagram
      </h2>
      <p className="mb-10 max-w-[520px] text-base text-muted-foreground">
        Connect your Instagram account to personalize your experience and unlock
        future insights. You can always do this later.
      </p>
      {value !== undefined ? (
        <div
          className="mb-6 w-full rounded-2xl border border-border bg-surface p-4"
          role="status"
        >
          <p className="font-semibold text-foreground">
            {value ? "Instagram connected" : "Not connected yet"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {value
              ? "Your saved connection status will be used for this programme."
              : "You skipped this for now. You can connect Instagram later."}
          </p>
        </div>
      ) : null}
      <div className="flex w-full flex-col gap-3 mb-4">
        <Button onClick={onConnect} variant="accent">
          <Camera className="size-5" />
          Connect Instagram
        </Button>
        <Button onClick={onSkip} variant="outline">
          Skip for now
        </Button>
      </div>
    </div>
  );
}
