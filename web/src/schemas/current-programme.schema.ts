import { z } from "zod";
import { programmeSchema } from "@/schemas/challenge-setup.schema";

// GET /programmes/current — the programme the user is doing now, as distinct
// from the one the setup questionnaire assigned. Null between programmes.
//
// The journey's own anchor and duration ride alongside the authored content:
// a second programme must count from its own day 1, not continue the first
// one's, so these come from the enrolment rather than the programme.
export const currentProgrammeSchema = z.object({
  slug: z.string(),
  day1ScheduledFor: z.string(),
  durationDays: z.number(),
  currentDay: z.number(),
  startedAt: z.string(),
  programme: programmeSchema,
});

export type CurrentProgramme = z.infer<typeof currentProgrammeSchema>;
