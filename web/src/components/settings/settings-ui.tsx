import type { ReactNode } from "react";
import Link from "next/link";
import { settingsSections, type SettingsSection } from "@/lib/settings";
import { cn } from "@/lib/utils";

export function SettingsSectionLabel({
  children,
  id,
}: {
  children: ReactNode;
  id?: string;
}) {
  return (
    <h2
      className="mb-4 text-[13px] font-semibold uppercase tracking-[0.04em] text-muted"
      id={id}
    >
      {children}
    </h2>
  );
}

export function SettingsRow({
  action,
  description,
  title,
  type,
}: {
  action: ReactNode;
  description: string;
  title: string;
  type?: string;
}) {
  return (
    <div className="flex min-h-17.5 items-center justify-between gap-5 border-b border-border py-3 last:border-0">
      <div className="min-w-0">
        <p
          className={`text-sm font-semibold ${type === "delete" ? "text-red-400" : "text-foreground"}`}
        >
          {title}
        </p>
        <p className="mt-0.5 text-[13px] leading-5 text-muted">{description}</p>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

export function SettingsStatusBadge({
  children,
  variant = "comingSoon",
}: {
  children: ReactNode;
  variant?: "connected" | "comingSoon";
}) {
  return (
    <span
      className={cn(
        "rounded-full bg-control px-2.5 py-1 text-[11px] font-semibold text-muted",
        variant === "connected" && "bg-success/10 text-success",
      )}
    >
      {children}
    </span>
  );
}

export function SettingsTabNav({ section }: { section: SettingsSection }) {
  return (
    <nav
      aria-label="Settings sections"
      className="-mx-1 mb-8 overflow-x-auto px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div className="flex min-w-max border-b-2 border-border">
        {settingsSections.map((item, index) => {
          const active = item.slug === section;

          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative whitespace-nowrap px-3.5 py-2.5 text-[13px] font-semibold text-muted transition-colors duration-150 hover:text-foreground focus-visible:z-10 focus-visible:text-foreground sm:px-5 sm:text-sm",
                index === 0 && "pl-0 sm:pl-0",
                active &&
                  "text-foreground after:absolute after:-bottom-0.5 after:left-3.5 after:right-3.5 after:h-0.5 after:bg-accent sm:after:left-5 sm:after:right-5",
                index === 0 && active && "after:left-0 sm:after:left-0",
              )}
              href={`/settings/${item.slug}`}
              key={item.slug}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
