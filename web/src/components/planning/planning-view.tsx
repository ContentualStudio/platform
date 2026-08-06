"use client";

import { IdeasSection } from "@/components/planning/ideas-section";
import { NotesSection } from "@/components/planning/notes-section";
import { OutputsSection } from "@/components/planning/outputs-section";
import {
  PlanningToast,
  usePlanningToast,
} from "@/components/planning/planning-toast";

export function PlanningView() {
  const { dismissToast, showToast, toast } = usePlanningToast();

  return (
    <div className="flex w-full flex-col gap-8">
      <OutputsSection onNotify={showToast} />
      <NotesSection />
      <IdeasSection />
      <PlanningToast onDismiss={dismissToast} toast={toast} />
    </div>
  );
}
