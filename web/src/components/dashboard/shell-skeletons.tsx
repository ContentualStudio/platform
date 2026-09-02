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
