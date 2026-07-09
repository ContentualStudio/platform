import { UserAvatar } from "@/components/dashboard/user-avatar";
import type { ProfileResponse } from "@/schemas/onboarding.schema";

interface DashboardHeaderProps {
  profile: ProfileResponse;
}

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

export function DashboardHeader({ profile }: DashboardHeaderProps) {
  const displayName = profile.stage1.name || profile.user.name;
  const firstName = firstNameFromProfile(profile);

  return (
    <header className="mb-8 flex items-start justify-between gap-6">
      <div className="min-w-0">
        <p className="mb-1 text-sm font-medium text-muted">Today</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          {timeGreeting()}, {firstName}
        </h1>
      </div>
      <UserAvatar image={profile.user.image} name={displayName} />
    </header>
  );
}
