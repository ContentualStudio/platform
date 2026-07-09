import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ProtectedShell } from "@/components/dashboard/protected-shell";
import { getCachedSession } from "@/lib/session-cache";
import { getProfileServer } from "@/lib/server-profile";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cached = await getCachedSession(await headers());

  if (!cached) {
    // Cache miss (expired or first request this minute) — fall back to the
    // real, DB-backed check. Pages that need actual profile data call
    // getProfileServer() too, but it's wrapped in React's cache(), so this
    // doesn't cost a second network round trip within the same request.
    const profile = await getProfileServer();

    if (!profile) {
      redirect("/auth/sign");
    }
  }

  return <ProtectedShell>{children}</ProtectedShell>;
}
