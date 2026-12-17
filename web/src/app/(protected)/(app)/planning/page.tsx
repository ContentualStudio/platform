import { notFound } from "next/navigation";
import { PlanningView } from "@/components/planning/planning-view";
import { showDeferredLaunchFeatures } from "@/lib/launch-visibility";

export default function PlanningPage() {
  if (!showDeferredLaunchFeatures) {
    notFound();
  }

  return <PlanningView />;
}
