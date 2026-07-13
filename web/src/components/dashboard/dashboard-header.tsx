"use client";

import { usePathname } from "next/navigation";
import { NotificationBell } from "@/components/dashboard/notification-bell";
import { UserAvatar } from "@/components/dashboard/user-avatar";
import type { ProfileResponse } from "@/schemas/onboarding.schema";

interface DashboardHeaderProps {
  profile: ProfileResponse;
}

// Explicit titles for routes whose pretty name differs from the slug.
const TITLE_OVERRIDES: Record<string, string> = {
  "cee-ai": "Cee AI",
  "challenge-setup": "Challenge Setup",
};

function firstNameFromProfile(profile: ProfileResponse) {
  const displayName = profile.stage1.name || profile.user.name;
  return displayName.split(" ")[0] || displayName;
}

function timeGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) {
    return "Good morning";
  }

  if (hour < 18) {
    return "Good afternoon";
  }

  return "Good evening";
}

function prettifySegment(segment: string) {
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Derive the page title from the last route segment, greeting on home. */
function pageTitleFromPath(pathname: string): string | null {
  if (pathname === "/dashboard") {
    return null;
  }

  const segments = pathname.split("/").filter(Boolean);
  const last = segments[segments.length - 1];

  if (!last) {
    return null;
  }

  return TITLE_OVERRIDES[last] ?? prettifySegment(last);
}

export function DashboardHeader({ profile }: DashboardHeaderProps) {
  const pathname = usePathname();
  const displayName = profile.stage1.name || profile.user.name;
  const pageTitle = pageTitleFromPath(pathname);
  const todaysDate = new Date();

  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(todaysDate);

  return (
    <header className="mb-8 flex items-start justify-between gap-6">
      <div className="min-w-0">
        <p className="mb-1 text-sm font-medium text-muted">
          Today - {formattedDate}
        </p>
        {pageTitle ? (
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            {pageTitle}
          </h1>
        ) : (
          <>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              {timeGreeting()}, {firstNameFromProfile(profile)}
            </h1>
          </>
        )}
      </div>
      <div className="flex flex-shrink-0 items-center gap-3">
        <NotificationBell />
        <UserAvatar image={profile.user.image} name={displayName} />
      </div>
    </header>
  );
}
