"use client";

import { Moon, Sun } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnalyticsNavIcon,
  HomeNavIcon,
  PlanningNavIcon,
  ProgramsNavIcon,
  StudioNavIcon,
} from "@/components/dashboard/nav-icons";
import { UpgradeNudge } from "@/components/billing/upgrade-nudge";
import { useTheme } from "@/components/theme/theme-provider";
import { BrandLogo } from "@/components/ui/brand-logo";
import { showDeferredLaunchFeatures } from "@/lib/launch-visibility";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", icon: HomeNavIcon, label: "Home" },
  { href: "/programs", icon: ProgramsNavIcon, label: "Programs" },
  { href: "/analytics", icon: AnalyticsNavIcon, label: "Analytics" },
  ...(showDeferredLaunchFeatures
    ? [{ href: "/planning", icon: PlanningNavIcon, label: "Planning" }]
    : []),
  { href: "/studio", icon: StudioNavIcon, label: "Studio" },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const { resolvedTheme, setPreference } = useTheme();
  const isDark = resolvedTheme === "dark";

  function isActiveRoute(href: string) {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto bg-surface px-6 py-6 min-[921px]:flex [@media(min-height:800px)]:py-9">
      <Link
        aria-label="Contentual dashboard"
        className="mb-6 block shrink-0 [@media(min-height:800px)]:mb-12 transition-opacity hover:opacity-90"
        href="/dashboard"
      >
        <BrandLogo />
      </Link>

      <nav className="mb-4 flex flex-1 flex-col gap-2 [@media(min-height:800px)]:gap-5">
        {navItems.map((item) => {
          const active = isActiveRoute(item.href);

          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-left text-base transition-colors",
                active
                  ? "font-extrabold text-foreground"
                  : "font-medium text-muted hover:bg-foreground/5 hover:text-foreground",
              )}
              href={item.href}
              key={item.label}
            >
              <item.icon active={active} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <UpgradeNudge className="mb-2 flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-semibold text-accent transition-colors hover:bg-accent/10" />

      <Link
        aria-current={isActiveRoute("/dashboard/cee-ai") ? "page" : undefined}
        className={cn(
          "mb-2 flex shrink-0 items-start gap-3 rounded-lg px-3 py-2 text-left text-base font-semibold transition-colors",
          isActiveRoute("/dashboard/cee-ai")
            ? "bg-accent/10 text-accent"
            : "text-accent hover:bg-accent/10",
        )}
        href="/dashboard/cee-ai"
      >
        <Image alt="" aria-hidden="true" height={20} src="/brand/onboarding-character.png" width={20} />
        <span className="flex min-w-0 flex-col items-start gap-1">
          Cee AI
          <span className="whitespace-nowrap rounded-badge bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent-text">
            Coming Soon
          </span>
        </span>
      </Link>

      <button
        className="flex shrink-0 items-center gap-3 rounded-md border border-border bg-control px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-control-hover"
        onClick={() => setPreference(isDark ? "light" : "dark")}
        type="button"
      >
        {isDark ? <Sun aria-hidden className="size-5" /> : <Moon aria-hidden className="size-5" />}
        {isDark ? "Light mode" : "Dark mode"}
      </button>
    </aside>
  );
}
