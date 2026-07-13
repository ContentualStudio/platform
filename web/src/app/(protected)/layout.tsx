import { redirect } from "next/navigation";
import { ProtectedShell } from "@/components/dashboard/protected-shell";
import { getProfileServer } from "@/lib/server-profile";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The shell renders a persistent header (name, avatar, notifications) on
  // every protected page, so we always need the profile here. getProfileServer
  // is wrapped in React's cache(), so pages that also read it within the same
  // request share this fetch rather than hitting the api twice.
  const profile = await getProfileServer();

  if (!profile) {
    redirect("/auth/sign");
  }

  return <ProtectedShell profile={profile}>{children}</ProtectedShell>;
}
