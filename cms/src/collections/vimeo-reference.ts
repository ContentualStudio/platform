// Lessons store a Vimeo reference as "<id>" or "<id>/<hash>". Unlisted videos
// only play in an embed when the private hash is included, so editors can paste
// the share link (vimeo.com/<id>/<hash>, or a player URL with ?h=<hash>) and it
// is normalised to the stored form.
const storedForm = /^\d+(?:\/[a-zA-Z0-9]+)?$/;

export function normaliseVimeoReference(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const raw = value.trim();
  if (!raw || storedForm.test(raw)) return raw || null;

  let url: URL;
  try {
    url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
  } catch {
    return raw;
  }
  if (!/(^|\.)vimeo\.com$/.test(url.hostname)) return raw;

  const parts = url.pathname.split("/").filter(Boolean);
  const idIndex = parts.findIndex((part) => /^\d+$/.test(part));
  if (idIndex === -1) return raw;

  const id = parts[idIndex];
  const pathHash = parts[idIndex + 1];
  const hash =
    url.searchParams.get("h") ??
    (pathHash && /^[a-zA-Z0-9]+$/.test(pathHash) ? pathHash : undefined);
  return hash ? `${id}/${hash}` : id;
}

export function validateVimeoReference(value: unknown): true | string {
  if (value === null || value === undefined || value === "") return true;
  return typeof value === "string" && storedForm.test(value)
    ? true
    : "Paste the Vimeo share link (e.g. https://vimeo.com/123456789/abc123def4) or enter 123456789/abc123def4.";
}
