export type ProgramsTab = "overview" | "tasks" | "achievements" | "programmes";

export function parseProgramsTab(
  value: string | string[] | undefined | null,
): ProgramsTab {
  const tab = Array.isArray(value) ? value[0] : value;

  if (tab === "tasks" || tab === "achievements" || tab === "programmes") {
    return tab;
  }

  return "overview";
}

export const FIRST_TAKE_FLOW = [
  {
    title: "One task per available day",
    body: "Work through 21 tasks in order, usually over 4–5 weeks. A missed day won’t reset earned milestones.",
  },
  {
    title: "Publish on scheduled tasks",
    body: "Your first post is on Task 8. You’ll publish eight pieces across the programme.",
  },
  {
    title: "Earn milestone badges",
    body: "Complete the milestone tasks to celebrate what you’ve achieved along the way.",
  },
];
