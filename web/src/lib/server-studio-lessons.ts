import { cookies } from "next/headers";
import { z } from "zod";
import { serverApiBaseUrl } from "@/lib/api-client";
import { billingTierKeySchema } from "@/schemas/billing.schema";

const studioLessonSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  summary: z.string().nullable(),
  attachmentsCount: z.number().int().nonnegative(),
  /** Authored in the CMS: the lowest plan that opens the body. */
  minimumTier: billingTierKeySchema.catch("free"),
  /** The api's answer for this user: body withheld until they upgrade. */
  locked: z.boolean().default(false),
});

export type StudioLessonSummary = z.infer<typeof studioLessonSchema>;

export async function getStudioLessonsServer(): Promise<StudioLessonSummary[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(`${serverApiBaseUrl}/studio/lessons`, {
    cache: "no-store",
    headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
  });

  if (!response.ok) {
    return [];
  }

  const payload: unknown = await response.json().catch(() => null);
  const parsed = studioLessonSchema.array().safeParse(payload);

  return parsed.success ? parsed.data : [];
}
