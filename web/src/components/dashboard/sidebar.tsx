"use client";

import * as React from "react";
import {
  Globe,
  Home,
  LogOut,
  Moon,
  Search,
  Sparkles,
  Sun,
  Trophy,
  Users,
  Video,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { signOut } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";

const navItems = [
  { href: "/dashboard", icon: Home, label: "Home" },
  { href: "/challenge", icon: Trophy, label: "Challenge" },
  { href: "/community", icon: Users, label: "Community" },
  { href: "/platforms", icon: Globe, label: "Platforms" },
  { href: "/research", icon: Search, label: "Research" },
  { href: "/studio", icon: Video, label: "Studio" },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isLogoutOpen, setIsLogoutOpen] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const [isDark, setIsDark] = React.useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return localStorage.getItem("theme") === "dark";
  });

  React.useEffect(() => {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }, [isDark]);

  function toggleTheme() {
    setIsDark((current) => !current);
  }

  function isActiveRoute(href: string) {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleSignOut() {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);

    try {
      await signOut();
    } finally {
      useAuthStore.getState().reset();
      router.replace("/auth/sign");
      router.refresh();
    }
  }

  return (
    <aside className="flex w-[300px] shrink-0 flex-col bg-surface px-6 py-9">
      <Link
        aria-label="Contentual dashboard"
        className="mb-12 flex size-12 items-center justify-center rounded-full bg-foreground text-xl font-bold text-background transition-opacity hover:opacity-90"
        href="/dashboard"
      >
        C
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
        onClick={toggleTheme}
        type="button"
      >
        {isDark ? <Sun className="size-5" /> : <Moon className="size-5" />}
        {isDark ? "Light mode" : "Dark mode"}
      </button>

      <Link
        aria-current={isActiveRoute("/dashboard/cee-ai") ? "page" : undefined}
        className={cn(
          "mt-6 flex items-center gap-3 rounded-md px-3 py-2 text-left text-[15px] font-semibold transition-colors",
          isActiveRoute("/dashboard/cee-ai")
            ? "bg-accent/10 text-accent"
            : "text-accent hover:bg-accent/10",
        )}
        href="/dashboard/cee-ai"
      >
        <Sparkles className="size-5" />
        Cee AI
      </Link>

      <button
        className="mt-4 flex items-center gap-3 rounded-md px-3 py-2 text-left text-[15px] text-muted transition-colors hover:bg-foreground/5 hover:text-foreground disabled:opacity-50"
        disabled={isSigningOut}
        onClick={() => setIsLogoutOpen(true)}
        type="button"
      >
        <LogOut className="size-5" />
        {isSigningOut ? "Signing out" : "Sign out"}
      </button>

      {isLogoutOpen ? (
        <div
          aria-labelledby="logout-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 p-4"
          role="dialog"
        >
          <div className="w-full max-w-[360px] rounded-2xl bg-popover p-6 text-popover-foreground shadow-menu">
            <h2
              className="text-xl font-extrabold tracking-tight text-foreground"
              id="logout-title"
            >
              Sign out?
            </h2>
            <p className="mt-2 text-[15px] leading-6 text-muted-foreground">
              You will need to sign in again to access your dashboard.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button
                disabled={isSigningOut}
                onClick={() => setIsLogoutOpen(false)}
                size="sm"
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
              <Button
                disabled={isSigningOut}
                onClick={() => void handleSignOut()}
                size="sm"
                type="button"
              >
                {isSigningOut ? "Signing out" : "Sign out"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
