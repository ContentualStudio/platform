import { z } from "zod";

// Authored programme tasks as returned by GET /programme-tasks. Extra CMS
// fields are allowed through so a new mirror column does not break the page.
export const programmeTaskSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    contentType: z.string(),
    weekIndex: z.number().int(),
    dayIndex: z.number().int(),
    dayNumber: z.number().int().optional(),
  })
  .passthrough();

export type ProgrammeTask = z.infer<typeof programmeTaskSchema>;
