import { Search } from "lucide-react";
import { SectionPlaceholder } from "@/components/dashboard/section-placeholder";

export default function ResearchPage() {
  return (
    <SectionPlaceholder
      description="Audience research, content ideas, and trend signals will live here."
      icon={Search}
      title="Research"
    />
  );
}
