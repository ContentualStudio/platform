"use client";

import * as React from "react";
import { FileText, Flag, Home, LineChart, Moon, Sun, Video } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/theme/theme-provider";
import { BrandLogo } from "@/components/ui/brand-logo";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", icon: Home, label: "Home" },
  { href: "/challenge", icon: Flag, label: "Programs" },
  { href: "/analytics", icon: LineChart, label: "Analytics" },
  { href: "/planning", icon: FileText, label: "Planning" },
  { href: "/studio", icon: Video, label: "Studio" },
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
    <aside className="hidden w-[300px] shrink-0 flex-col bg-surface px-6 py-9 md:flex">
      <Link
        aria-label="Contentual dashboard"
        className="mb-12 block transition-opacity hover:opacity-90"
        href="/dashboard"
      >
        <BrandLogo />
      </Link>

      <nav className="flex flex-1 flex-col gap-5">
        {navItems.map((item) => {
          const active = isActiveRoute(item.href);

          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-left text-[15px] transition-colors",
                active
                  ? "font-semibold text-accent"
                  : "text-muted hover:bg-foreground/5 hover:text-foreground",
              )}
              href={item.href}
              key={item.label}
            >
              <item.icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <button
        className="flex items-center gap-3 rounded-md px-3 py-2 text-left text-[15px] text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
        onClick={() => setPreference(isDark ? "light" : "dark")}
        type="button"
      >
        {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
        {isDark ? "Light mode" : "Dark mode"}
      </button>

      <Link
        aria-current={isActiveRoute("/dashboard/cee-ai") ? "page" : undefined}
        className={cn(
          "mt-2 flex items-center gap-3 rounded-md px-3 py-2 text-left text-[15px] font-semibold transition-colors",
          isActiveRoute("/dashboard/cee-ai")
            ? "bg-accent/10 text-accent"
            : "text-accent hover:bg-accent/10",
        )}
        href="/dashboard/cee-ai"
      >
        <Image alt="" aria-hidden="true" height={20} src="/brand/onboarding-character.png" width={20} />
        Cee AI
      </Link>
    </aside>
  );
}
