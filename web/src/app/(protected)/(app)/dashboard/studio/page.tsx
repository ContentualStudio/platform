import { Video } from "lucide-react";
import { SectionPlaceholder } from "@/components/dashboard/section-placeholder";

export default function StudioPage() {
  return (
    <SectionPlaceholder
      description="Drafts, creative assets, and production workflows will live here."
      icon={Video}
      title="Studio"
    />
  );
}
