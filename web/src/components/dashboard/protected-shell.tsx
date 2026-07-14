"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { useTheme } from "@/components/theme/theme-provider";
import type { ThemePreference } from "@/lib/theme";
import type { ProfileResponse } from "@/schemas/onboarding.schema";

function PersistedThemeSync({ theme }: { theme: ThemePreference }) {
  const { setPreference } = useTheme();

  React.useEffect(() => {
    setPreference(theme);
  }, [setPreference, theme]);

  return null;
}

export function ProtectedShell({
  children,
  profile,
}: {
  children: React.ReactNode;
  profile: ProfileResponse;
}) {
  const pathname = usePathname();
  const isOnboarding = pathname.startsWith("/onboarding");
  // Gated setup/welcome flow renders its own full-screen chrome — keep the
  // sidebar but suppress the persistent header there.
  const showHeader =
    !pathname.startsWith("/challenge-setup") &&
    !pathname.startsWith("/settings");

  if (isOnboarding) {
    return children;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <PersistedThemeSync theme={profile.preferences.theme} />
      <DashboardSidebar />
      <div className="flex-1 overflow-y-auto p-10">
        {showHeader ? <DashboardHeader profile={profile} /> : null}
        {children}
      </div>
    </div>
  );
}
