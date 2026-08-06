import { notFound, redirect } from "next/navigation";
import { SettingsShell } from "@/components/settings/settings-shell";
import { getChallengeSetupServer } from "@/lib/server-challenge-setup";
import { getProfileServer } from "@/lib/server-profile";
import { parseSettingsSection } from "@/lib/settings";

export default async function SettingsSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section: rawSection } = await params;
  const section = parseSettingsSection(rawSection);

  if (!section) {
    notFound();
  }

  const [profile, setup] = await Promise.all([
    getProfileServer(),
    getChallengeSetupServer(),
  ]);

  if (!profile) {
    redirect("/auth/sign");
  }

  return <SettingsShell profile={profile} section={section} setup={setup} />;
}
