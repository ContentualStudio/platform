import { Users } from "lucide-react";
import { SectionPlaceholder } from "@/components/dashboard/section-placeholder";

export default function CommunityPage() {
  return (
    <SectionPlaceholder
      description="Community activity, creator groups, and collaboration prompts will live here."
      icon={Users}
      title="Community"
    />
  );
}
