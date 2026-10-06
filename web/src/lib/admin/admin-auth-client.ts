import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

const errorSchema = z
  .object({ code: z.string().optional(), message: z.string().optional() })
  .catch({});

export class AdminAuthError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = "AdminAuthError";
  }
}

async function post(path: string, body: Record<string, unknown> = {}) {
  const { response, rawPayload } = await apiFetch(path, {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const payload = errorSchema.parse(rawPayload);

    throw new AdminAuthError(
      payload.message ?? "Something went wrong. Please try again.",
      payload.code ?? "ADMIN_AUTH_FAILED",
    );
  }
}

/**
 * Always resolves for a well-formed email: the api answers the same way
 * whether or not the address belongs to an admin, so neither does this.
 */
export function sendAdminCode(email: string) {
  return post("/admin-auth/send-code", { email });
}

export function verifyAdminCode(email: string, code: string) {
  return post("/admin-auth/verify-code", { email, code });
}

export function signOutAdmin() {
  return post("/admin-auth/sign-out");
}
