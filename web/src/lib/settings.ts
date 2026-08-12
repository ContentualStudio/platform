export const settingsSections = [
  { label: "Your journey", slug: "journey" },
  { label: "Profile", slug: "profile" },
  { label: "Linked accounts", slug: "linked" },
  { label: "Notifications", slug: "notifications" },
  { label: "Account", slug: "account" },
] as const;

export type SettingsSection = (typeof settingsSections)[number]["slug"];

export function parseSettingsSection(
  value: string | undefined,
): SettingsSection | null {
  return (
    settingsSections.find((section) => section.slug === value)?.slug ?? null
  );
}
