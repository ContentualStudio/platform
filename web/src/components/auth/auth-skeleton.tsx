/** Sign-in card frame, prerendered while the session check streams in. */
export function AuthSkeleton() {
  return (
    <main className="flex min-h-screen w-full bg-background text-foreground">
      <div className="flex w-full flex-col items-center justify-center px-6 py-16 md:w-1/2">
        <div
          aria-hidden
          data-skeleton
          className="mx-auto flex w-full max-w-[352px] animate-pulse flex-col items-center"
        >
          <div className="mb-20 size-20 rounded-full bg-foreground/10" />
          <div className="mb-8 h-7 w-48 rounded-lg bg-foreground/5" />
          <div className="h-[52px] w-full rounded-lg bg-surface" />
          <div className="mt-3 h-[52px] w-full rounded-lg bg-surface" />
          <div className="mt-8 h-[48px] w-full rounded-full bg-surface" />
        </div>
      </div>
      <div className="fixed inset-y-0 right-0 hidden w-1/2 bg-surface md:block" />
    </main>
  );
}
