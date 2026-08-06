import { Trophy } from "lucide-react";
import { SectionPlaceholder } from "@/components/dashboard/section-placeholder";

export default function ChallengesPage() {
  return (
    <SectionPlaceholder
      description="Challenge planning, progress, and recommendations will live here."
      icon={Trophy}
      title="Challenges"
    />
  );
}
