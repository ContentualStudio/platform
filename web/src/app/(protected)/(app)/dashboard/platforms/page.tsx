import { Globe } from "lucide-react";
import { SectionPlaceholder } from "@/components/dashboard/section-placeholder";

export default function PlatformsPage() {
  return (
    <SectionPlaceholder
      description="Connected social platforms, account health, and posting channels will live here."
      icon={Globe}
      title="Platforms"
    />
  );
}
