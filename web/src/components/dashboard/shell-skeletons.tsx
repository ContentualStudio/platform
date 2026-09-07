/**
 * Placeholders rendered into the prerendered shell while request-time chrome
 * streams in. They mirror the real layout's dimensions so nothing shifts once
 * the profile-dependent UI arrives.
 */

export function SidebarSkeleton() {
  return (
    <aside
      aria-hidden
      data-skeleton
      className="hidden w-60 shrink-0 flex-col bg-surface px-6 py-9 min-[921px]:flex"
    >
      <div className="mb-12 size-12 rounded-full bg-foreground/10" />
      <div className="flex flex-1 flex-col gap-5">
        {["home", "challenge", "community", "analytics", "research", "studio"].map(
          (item) => (
            <div className="h-9 rounded-lg bg-foreground/5" key={item} />
          ),
        )}
      </div>
    </aside>
  );
}

export function HeaderSkeleton() {
  return (
    <div aria-hidden data-skeleton className="mb-8 flex items-center justify-between">
      <div className="h-9 w-64 rounded-lg bg-foreground/5" />
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-full bg-foreground/5" />
        <div className="size-10 rounded-full bg-foreground/5" />
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div aria-hidden data-skeleton className="w-full space-y-6">
      <div className="h-[280px] rounded-2xl bg-foreground/5" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {["one", "two", "three"].map((item) => (
          <div className="h-[220px] rounded-2xl bg-foreground/5" key={item} />
        ))}
      </div>
    </div>
  );
}

/**
 * The daily cockpit's own fallback. `PageSkeleton` is the generic one shared
 * by every protected page; this one mirrors the dashboard — calendar strip,
 * task card, check-in card — so the skeleton card sits where today's task
 * lands and the layout does not shift when it resolves.
 */
export function DashboardSkeleton() {
  return (
    <div aria-hidden data-skeleton className="w-full pb-14">
      <div className="flex flex-col gap-5.5">
        <div className="h-22 rounded-xl bg-foreground/5" />
        <div className="grid grid-cols-1 items-center gap-4.5 xl:grid-cols-[minmax(0,1fr)_auto]">
          <div className="h-27 rounded-2xl bg-foreground/5" />
          <div className="grid grid-cols-3 gap-2">
            {["day", "streak", "progress"].map((item) => (
              <div className="h-19 min-w-28 rounded-xl bg-foreground/5" key={item} />
            ))}
          </div>
        </div>
        <div className="grid gap-5.5 lg:grid-cols-[1.12fr_0.88fr]">
          <TaskCardSkeleton />
          <div className="min-h-115 rounded-2xl bg-foreground/5" />
        </div>
        <div className="grid gap-5.5 lg:grid-cols-[1.12fr_0.88fr]">
          <div className="min-h-31.5 rounded-2xl bg-foreground/5" />
          <div className="min-h-31.5 rounded-2xl bg-foreground/5" />
        </div>
      </div>
    </div>
  );
}

/** The card itself, sized to the real one so today's task drops straight in. */
function TaskCardSkeleton() {
  return (
    <div className="min-h-115 rounded-2xl bg-surface p-7.5">
      <div className="mb-4 h-3 w-28 rounded-full bg-foreground/5" />
      <div className="mb-3 h-8 w-3/4 rounded-lg bg-foreground/5" />
      <div className="mb-6 h-4 w-full rounded-lg bg-foreground/5" />
      <div className="mb-6 flex gap-2">
        {["type", "slot", "post"].map((item) => (
          <div className="h-7 w-24 rounded-full bg-foreground/5" key={item} />
        ))}
      </div>
      <div className="mb-6 grid grid-cols-1 gap-2.25 sm:grid-cols-2">
        {["one", "two", "three", "four"].map((item) => (
          <div className="h-12 rounded-xl bg-foreground/5" key={item} />
        ))}
      </div>
      <div className="h-11.5 w-44 rounded-full bg-foreground/5" />
    </div>
  );
}

/** The eligible-programmes list: a header and a grid of programme cards. */
export function EligibleProgrammesSkeleton() {
  return (
    <div aria-hidden data-skeleton className="w-full pb-14">
      <div className="mb-6">
        <div className="mb-2 h-3 w-28 rounded-full bg-foreground/5" />
        <div className="mb-3 h-8 w-64 rounded-lg bg-foreground/5" />
        <div className="h-4 w-full max-w-xl rounded-lg bg-foreground/5" />
      </div>
      <div className="grid grid-cols-1 gap-5.5 md:grid-cols-2 xl:grid-cols-3">
        {["one", "two", "three"].map((item) => (
          <div className="min-h-64 rounded-2xl bg-surface p-6" key={item}>
            <div className="mb-3 flex gap-2">
              <div className="h-7 w-20 rounded-full bg-foreground/5" />
              <div className="h-7 w-24 rounded-full bg-foreground/5" />
            </div>
            <div className="mb-3 h-6 w-3/4 rounded-lg bg-foreground/5" />
            <div className="mb-2 h-4 w-full rounded-lg bg-foreground/5" />
            <div className="h-4 w-2/3 rounded-lg bg-foreground/5" />
            <div className="mt-8 h-11.5 w-full rounded-full bg-foreground/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
