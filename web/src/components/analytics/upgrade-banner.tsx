export function UpgradeBanner({ onUpgrade }: { onUpgrade: () => void }) {
  return (
    <div className="mb-12 flex flex-col items-center justify-between gap-6 rounded-[36px] bg-accent-soft p-8 text-center md:flex-row md:text-left">
      <div>
        <h3 className="mb-1 text-xl font-bold text-foreground">
          Unlock the full picture
        </h3>
        <p className="text-sm text-muted-foreground">
          Upgrade to Creator or Pro for 90-day growth graphs, full post
          analytics, and deeper insights.
        </p>
      </div>
      <button
        className="flex-shrink-0 rounded-full bg-primary px-9 py-3.5 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        onClick={onUpgrade}
        type="button"
      >
        Compare plans
      </button>
    </div>
  );
}
