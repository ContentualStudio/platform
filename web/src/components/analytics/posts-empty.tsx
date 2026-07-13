import { ImageIcon } from "lucide-react";
import { AnalyticsMessage } from "@/components/analytics/analytics-message";

export function PostsEmpty() {
  return (
    <AnalyticsMessage
      description="Post performance data will appear here once you start publishing."
      icon={ImageIcon}
      title="No posts yet"
    />
  );
}
