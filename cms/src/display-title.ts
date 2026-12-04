// Editors prefix titles with a CMS-only code such as "P1 - M1 - L1:" to tell
// programme content apart in the admin. Creators must never see it, so the
// code is stripped as the title is mirrored to the app.
const cmsCodePrefix =
  /^\s*(?:[A-Z]{1,3}\d+\s*[-\u2013\u2014]\s*)*[A-Z]{1,3}\d+\s*:\s*/;

export function displayTitle(value: unknown): string | null {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return null;
  return raw.replace(cmsCodePrefix, "").trim() || raw;
}
