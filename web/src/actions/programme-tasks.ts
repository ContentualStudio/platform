"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { serverApiBaseUrl } from "@/lib/api-client";
import { defineServerAction } from "@/lib/server/action";

const taskIdSchema = z.object({
  taskId: z.string().min(1),
});

async function postTaskOutcome(taskId: string, outcome: "complete" | "skip") {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${serverApiBaseUrl}/programme-tasks/${taskId}/${outcome}`,
    {
      method: "POST",
      cache: "no-store",
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
    },
  );

  if (!response.ok) {
    throw new Error(`Task ${outcome} failed with status ${response.status}`);
  }

  return (await response.json()) as { recorded: boolean };
}

export const completeProgrammeTaskAction = defineServerAction({
  name: "completeProgrammeTask",
  input: taskIdSchema,
  rateLimit: "mutation",
  failureMessage:
    "We couldn't save your task completion. Please try again.",
  handler: async ({ taskId }) => postTaskOutcome(taskId, "complete"),
});

export const skipProgrammeTaskAction = defineServerAction({
  name: "skipProgrammeTask",
  input: taskIdSchema,
  rateLimit: "mutation",
  failureMessage: "We couldn't save your task skip. Please try again.",
  handler: async ({ taskId }) => postTaskOutcome(taskId, "skip"),
});
