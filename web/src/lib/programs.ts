export type ProgramsTab = "overview" | "tasks" | "achievements";

export function parseProgramsTab(
  value: string | string[] | undefined | null,
): ProgramsTab {
  const tab = Array.isArray(value) ? value[0] : value;

  if (tab === "tasks" || tab === "achievements") {
    return tab;
  }

  return "overview";
}
