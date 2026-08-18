const COVERS: Record<string, string> = {
  "15-day-jumpstart": "/brand/15-day-jumpstart-cover.png",
  "30-day-foundation": "/brand/30-day-foundation-cover.png",
};

export function coverForProgramme(id: string): string {
  return COVERS[id] ?? "/brand/challenge-hero-bg.jpg";
}
