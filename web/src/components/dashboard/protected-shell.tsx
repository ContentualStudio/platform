"use client";

import { usePathname } from "next/navigation";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import type { ProfileResponse } from "@/schemas/onboarding.schema";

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
  const showHeader = !pathname.startsWith("/challenge-setup");

  if (isOnboarding) {
    return children;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 overflow-y-auto p-10">
        {showHeader ? <DashboardHeader profile={profile} /> : null}
        {children}
      </div>
    </div>
  );
}
