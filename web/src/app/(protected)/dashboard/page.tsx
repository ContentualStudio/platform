import Link from "next/link";
import { Button } from "@/components/ui/button";
import { loadStageContext } from "@/lib/stage-gate";

export default async function DashboardPage() {
  const { setup } = await loadStageContext();
  const programmeStarted = Boolean(setup?.programmeStarted);

  return (
    <main className="w-full">
      <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-[1.2fr_0.8fr]">
        <div className="flex min-h-[280px] flex-col justify-between rounded-xl bg-accent p-6 text-accent-foreground">
          <div>
            <h2 className="text-4xl font-extrabold leading-[1.1] tracking-tight">
              {programmeStarted ? (
                <>
                  Your Challenge
                  <br />
                  Is Underway.
                </>
              ) : (
                <>
                  Start Your
                  <br />
                  First Challenge.
                </>
              )}
            </h2>
            <p className="mt-2 text-[15px] text-accent-foreground/85">
              {programmeStarted
                ? "Jump back into your daily tasks and keep your streak alive."
                : "Let's help you get set up for your first creative challenge."}
            </p>
          </div>
          <Button
            asChild
            className="mt-4 self-start bg-background text-foreground hover:opacity-90"
          >
            <Link href={programmeStarted ? "/challenge" : "/challenge-setup"}>
              {programmeStarted ? "View Challenge" : "Get Started"}
            </Link>
          </Button>
        </div>

        <div className="flex min-h-[280px] flex-col justify-between rounded-[32px] bg-surface p-6">
          <div>
            <h2 className="text-3xl font-extrabold leading-[1.1] tracking-tight text-foreground">
              View Your
              <br />
              <span className="text-accent">Insights.</span>
            </h2>
            <p className="mt-2 text-[15px] text-muted-foreground">
              Set up your social accounts to activate analytics.
            </p>
          </div>
          <Button className="mt-4 self-start" variant="default">
            Connect
          </Button>
        </div>
      </div>

      <h2 className="mb-3 text-2xl font-extrabold tracking-tight text-foreground">
        Browse Popular Challenges
      </h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          { title: "The Jump Start", meta: "15 Day · Beginner" },
          { title: "The Foundation", meta: "30 Day · Intermediate" },
          { title: "The Growth", meta: "30 Day · Advanced" },
        ].map((challenge) => (
          <div
            className="flex min-h-[220px] flex-col justify-between rounded-[32px] bg-surface p-6"
            key={challenge.title}
          >
            <div>
              <p className="mb-3 text-[13px] font-semibold text-muted-foreground">
                {challenge.meta}
              </p>
              <p className="text-2xl font-extrabold leading-tight tracking-tight text-foreground">
                {challenge.title}
              </p>
              <p className="font-serif text-lg italic text-muted-foreground">
                Challenge
              </p>
            </div>
            <Button className="mt-4 self-start" size="sm" variant="outline">
              View Plan
            </Button>
          </div>
        ))}
      </div>
    </main>
  );
}
