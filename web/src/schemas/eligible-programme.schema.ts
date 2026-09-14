import { z } from "zod";

// GET /programmes/eligible — every programme the authenticated user may start.
// Programmes are identified by slug throughout; no name is ever a key.
export const eligibleProgrammeSchema = z.object({
  slug: z.string(),
  title: z.string(),
  track: z.string().nullable(),
  durationDays: z.number(),
  durationLabel: z.string(),
  description: z.string(),
  locked: z.boolean(),
  unlocked: z.boolean(),
  unlockedAt: z.string().nullable(),
  newlyUnlocked: z.boolean(),
  active: z.boolean(),
  /** The lowest plan that may start it; "free" when unauthored. */
  minimumTier: z.string().default("free"),
  /**
   * Listed but not startable on the current plan. Distinct from `locked`,
   * which is the engine's unlock gate: this one is answered by an upgrade.
   */
  requiresUpgrade: z.boolean().default(false),
});

export type EligibleProgramme = z.infer<typeof eligibleProgrammeSchema>;
