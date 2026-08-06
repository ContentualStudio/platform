import { ProtectedShell } from "@/components/dashboard/protected-shell";

// Routes with their own full-bleed hero (no room for the shell's default
// p-10) still get the sidebar, just without the padding — see
// ProtectedShell's noPadding prop.
export default function ImmersiveShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedShell noPadding>{children}</ProtectedShell>;
}
