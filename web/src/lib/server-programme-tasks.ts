import { cookies } from "next/headers";
import { serverApiBaseUrl } from "@/lib/api-client";
import {
  programmeTaskSchema,
  type ProgrammeTask,
} from "@/schemas/programme-task.schema";

export async function getProgrammeTasksServer(): Promise<ProgrammeTask[]> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(`${serverApiBaseUrl}/programme-tasks`, {
    cache: "no-store",
    headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
  });

  if (!response.ok) {
    return [];
  }

  const payload: unknown = await response.json().catch(() => null);
  const parsed = programmeTaskSchema.array().safeParse(payload);

  return parsed.success ? parsed.data : [];
}
