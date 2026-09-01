"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { CeeMascot } from "@/components/brand/cee-mascot";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function WelcomeVideo({
  name,
  onContinue,
}: {
  name: string;
  onContinue: () => void;
}) {
  const [ceeVisible, setCeeVisible] = React.useState(false);
  const [ceeCelebrating, setCeeCelebrating] = React.useState(false);
  const [messageVisible, setMessageVisible] = React.useState(false);
  const [videoVisible, setVideoVisible] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const frame = window.requestAnimationFrame(() => setCeeVisible(true));
    const celebrateTimer = window.setTimeout(
      () => setCeeCelebrating(true),
      reducedMotion ? 0 : 650,
    );
    const messageTimer = window.setTimeout(
      () => setMessageVisible(true),
      reducedMotion ? 100 : 1_150,
    );
    const videoTimer = window.setTimeout(
      () => setVideoVisible(true),
      reducedMotion ? 1_400 : 4_000,
    );

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(celebrateTimer);
      window.clearTimeout(messageTimer);
      window.clearTimeout(videoTimer);
    };
  }, []);

  function handleContinue() {
    if (leaving) {
      return;
    }
    setLeaving(true);
    videoRef.current?.pause();
    window.setTimeout(onContinue, 450);
  }

  return (
    <main
      aria-label="Welcome to Contentual.ai"
      aria-modal="true"
      className={cn(
        "fixed inset-0 z-50 min-h-dvh overflow-hidden transition-colors duration-[450ms] ease-out motion-reduce:transition-none",
        videoVisible || leaving ? "bg-black" : "bg-transparent",
      )}
      role="dialog"
    >
      <section
        aria-hidden={videoVisible || undefined}
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-background px-6 text-center transition-[opacity,transform] duration-700 ease-in-out motion-reduce:transition-none",
          videoVisible
            ? "pointer-events-none scale-[0.97] opacity-0"
            : "scale-100 opacity-100",
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,var(--ds-accent-glow)_0%,transparent_68%)] opacity-75"
        />
        <div
          className={cn(
            "relative z-1 translate-y-5 scale-[0.58] opacity-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none",
            ceeVisible && "translate-y-0 scale-100 opacity-100",
          )}
        >
          <div className={cn(ceeCelebrating && "onboarding-cee-hop")}>
            <CeeMascot
              expression={ceeCelebrating ? "yes" : "idle"}
              size={176}
            />
          </div>
        </div>

        <div
          aria-live="polite"
          className={cn(
            "relative z-1 mt-4 max-w-xl translate-y-4 rounded-3xl border border-border bg-surface px-7 py-6 opacity-0 shadow-raised transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none sm:px-10",
            messageVisible && "translate-y-0 opacity-100",
          )}
        >
          <span
            aria-hidden="true"
            className="absolute -top-2.5 left-1/2 size-5 -translate-x-1/2 rotate-45 border-l border-t border-border bg-surface"
          />
          <h1 className="text-fluid-md font-extrabold leading-tight tracking-tight text-foreground">
            Thank you for answering the questions{name ? `, ${name}` : ""}.
          </h1>
          <p className="mt-2 font-georgia text-xl italic text-accent sm:text-2xl">
            Now please watch this video.
          </p>
        </div>
      </section>

      <section
        aria-hidden={!videoVisible || leaving}
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-black px-4 py-8 text-white opacity-0 transition-opacity ease-in-out motion-reduce:transition-none sm:px-8",
          leaving ? "duration-[450ms]" : "duration-[800ms]",
          videoVisible && !leaving
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none",
        )}
        inert={!videoVisible || leaving || undefined}
      >
        <div
          className={cn(
            "w-full max-w-5xl translate-y-4 scale-[0.985] overflow-hidden rounded-3xl border border-white/10 bg-[#111] opacity-0 shadow-2xl transition-[opacity,transform] delay-200 duration-[600ms] ease-out motion-reduce:transition-none",
            videoVisible && "translate-y-0 scale-100 opacity-100",
          )}
        >
          {/* The supplied master has no caption or transcript track to attach. */}
          {/* oxlint-disable-next-line jsx-a11y/media-has-caption */}
          <video
            className="aspect-video w-full bg-black object-contain"
            controls
            playsInline
            poster="/media/welcome-video-poster.jpg"
            preload="metadata"
            ref={videoRef}
            tabIndex={videoVisible && !leaving ? 0 : -1}
          >
            <source src="/media/welcome-video.mp4" type="video/mp4" />
            Your browser does not support embedded video.
          </video>
          <div className="flex flex-col gap-6 px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                Welcome to Contentual.ai
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                A quick hello before you begin{name ? `, ${name}` : ""}.
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <button
                className="rounded-full px-4 py-2.5 text-sm font-semibold text-white/65 transition-colors hover:text-white"
                disabled={leaving || !videoVisible}
                onClick={handleContinue}
                type="button"
              >
                Skip
              </button>
              <Button
                disabled={leaving || !videoVisible}
                onClick={handleContinue}
                variant="accent"
              >
                Continue to dashboard
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
