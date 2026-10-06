"use server";

import { cookies } from "next/headers";
import type { ZodType } from "zod";
import { serverApiBaseUrl } from "@/lib/api-client";
import { defineServerAction } from "@/lib/server/action";
import { ActionFailure } from "@/lib/server/result";
import {
  inviteAdminInputSchema,
  inviteAdminResultSchema,
  removeAdminInputSchema,
  removeAdminResultSchema,
  type InviteAdminInput,
  type InviteAdminResult,
  type RemoveAdminInput,
  type RemoveAdminResult,
} from "@/schemas/admin-team.schema";

/**
 * A write to the admin team api as the signed-in team member. The api's own
 * refusals (last admin, removing yourself, an expired session) come back as
 * named failures the form shows as they are.
 */
async function sendToAdminApi<T>(
  method: "POST" | "DELETE",
  path: string,
  body: unknown,
  schema: ZodType<T>,
  fallbackMessage: string,
): Promise<T> {
  const cookieHeader = (await cookies()).toString();
  const response = await fetch(`${serverApiBaseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });
  const payload: { code?: unknown; message?: unknown } = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ActionFailure(
      typeof payload.code === "string" ? payload.code : "ADMIN_TEAM_FAILED",
      typeof payload.message === "string" ? payload.message : fallbackMessage,
    );
  }

  return schema.parse(payload);
}

const inviteFailure = "We couldn't add that admin. Try again.";
const removeFailure = "We couldn't remove that admin. Try again.";

export const inviteAdminAction = defineServerAction<InviteAdminResult, InviteAdminInput>({
  name: "inviteAdmin",
  // Each invite sends an email.
  rateLimit: "mutation",
  input: inviteAdminInputSchema,
  failureMessage: inviteFailure,
  handler: (input) =>
    sendToAdminApi("POST", "/admin/team/invite", input, inviteAdminResultSchema, inviteFailure),
});

export const removeAdminAction = defineServerAction<RemoveAdminResult, RemoveAdminInput>({
  name: "removeAdmin",
  rateLimit: "mutation",
  input: removeAdminInputSchema,
  failureMessage: removeFailure,
  handler: ({ id }) =>
    sendToAdminApi(
      "DELETE",
      `/admin/team/${encodeURIComponent(id)}`,
      undefined,
      removeAdminResultSchema,
      removeFailure,
    ),
});
