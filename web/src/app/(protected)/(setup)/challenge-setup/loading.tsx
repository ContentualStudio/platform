export default function ChallengeSetupLoading() {
  return (
    <div
      aria-label="Loading saved challenge setup answers"
      className="mx-auto flex min-h-screen w-full max-w-[840px] animate-pulse flex-col px-6 pt-24 md:pt-32"
      role="status"
    >
      <div className="mb-10 flex gap-1.5">
        {Array.from({ length: 8 }).map((_, index) => (
          <div className="h-1 flex-1 rounded-full bg-border" key={index} />
        ))}
      </div>
      <div className="h-10 w-3/4 rounded-lg bg-surface" />
      <div className="mt-8 flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div className="h-[52px] rounded-[13px] bg-surface" key={index} />
        ))}
      </div>
    </div>
  );
}
