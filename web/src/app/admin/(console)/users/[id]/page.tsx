import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import {
  AdminUserBadges,
  AdminUserHeader,
  AdminUserHeaderSkeleton,
  AdminUserPlatform,
  AdminUserProgrammes,
  AdminUserProgress,
  PanelSkeleton,
} from "@/components/admin/users/admin-user-detail";
import { RetryBoundary } from "@/components/error/retry-boundary";
import { backToUsersHref } from "@/lib/admin/admin-users-search";

export const metadata: Metadata = { title: "User" };

/**
 * One account's operational state. Read-only: every panel reads its own
 * endpoint inside its own boundary, so one failing data source shows an
 * inline retry while the others still render.
 */
export default function AdminUserPage({ params, searchParams }: PageProps<"/admin/users/[id]">) {
  return (
    <>
      <Suspense fallback={<BackLink href="/admin/users" />}>
        <BackToUsers searchParams={searchParams} />
      </Suspense>

      <RetryBoundary description="We couldn't load this user." title="User unavailable">
        <Suspense fallback={<AdminUserHeaderSkeleton />}>
          <AdminUserHeader params={params} />
        </Suspense>
      </RetryBoundary>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <PanelBoundary rows={4} title="Programmes">
            <AdminUserProgrammes params={params} />
          </PanelBoundary>
          <PanelBoundary title="Badges">
            <AdminUserBadges params={params} />
          </PanelBoundary>
        </div>
        <div className="flex flex-col gap-6">
          <PanelBoundary rows={2} title="Streak & level">
            <AdminUserProgress params={params} />
          </PanelBoundary>
          <PanelBoundary rows={4} title="Instagram">
            <AdminUserPlatform params={params} />
          </PanelBoundary>
        </div>
      </div>
    </>
  );
}

// One title drives the skeleton, the error and (inside the panel) the heading.
function PanelBoundary({
  title,
  rows,
  children,
}: {
  title: string;
  rows?: number;
  children: ReactNode;
}) {
  return (
    <RetryBoundary description={`We couldn't load ${title.toLowerCase()}.`} title={`${title} unavailable`}>
      <Suspense fallback={<PanelSkeleton rows={rows} title={title} />}>{children}</Suspense>
    </RetryBoundary>
  );
}

async function BackToUsers({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BackLink href={backToUsersHref((await searchParams).from)} />;
}

function BackLink({ href }: { href: string }) {
  return (
    <Link
      className="flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      href={href}
    >
      <ArrowLeft className="size-4" />
      Users
    </Link>
  );
}
