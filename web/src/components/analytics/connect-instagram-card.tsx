import { ImageIcon } from "lucide-react";
import { AnalyticsMessage } from "@/components/analytics/analytics-message";
import { Spinner } from "@/components/ui/spinner";

/**
 * Unconnected state for the snapshot. Also reused (with a compact title) as the
 * growth section's unconnected state.
 */
export function ConnectInstagramCard({
  title = "Connect your Instagram",
  description = "Link your Instagram account to unlock follower insights, growth trends, and post performance analytics.",
  connecting,
  onConnect,
}: {
  title?: string;
  description?: string;
  connecting: boolean;
  onConnect: () => void;
}) {
  return (
    <AnalyticsMessage
      description={description}
      icon={ImageIcon}
      title={title}
      action={
        <button
          className="inline-flex items-center gap-2 rounded-full bg-primary px-9 py-3.5 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
          disabled={connecting}
          onClick={onConnect}
          type="button"
        >
          {connecting ? <Spinner className="size-4" /> : null}
          {connecting ? "Connecting…" : "Connect Instagram"}
        </button>
      }
    />
  );
}
