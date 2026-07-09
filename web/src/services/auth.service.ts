import { apiFetch, apiBaseUrl } from "@/lib/api-client";
import {
  authErrorResponseSchema,
  authResponseSchema,
  sendCodeRequestSchema,
  type SendCodeRequest,
  verifyCodeRequestSchema,
  type VerifyCodeRequest,
} from "@/schemas/auth.schema";

export const authApiUrl = apiBaseUrl;

export class AuthServiceError extends Error {
  constructor(
    message: string,
    readonly code = "AUTH_REQUEST_FAILED",
  ) {
    super(message);
    this.name = "AuthServiceError";
  }
}

async function postAuth(path: string, body: Record<string, string>) {
  const { response, rawPayload } = await apiFetch(path, {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const payload = authErrorResponseSchema.parse(rawPayload);
    throw new AuthServiceError(
      payload.message ?? payload.code ?? "Auth request failed.",
      payload.code ?? "AUTH_REQUEST_FAILED",
    );
  }

  return authResponseSchema.parse(rawPayload);
}

export async function sendEmailCode(input: SendCodeRequest) {
  const payload = sendCodeRequestSchema.parse(input);
  return postAuth("/auth/email/send-code", payload);
}

export async function verifyEmailCode(input: VerifyCodeRequest) {
  const payload = verifyCodeRequestSchema.parse(input);
  return postAuth("/auth/email/verify-code", payload);
}

export async function signOut() {
  return postAuth("/auth/sign-out", {});
}

export function getGoogleAuthUrl() {
  return `${authApiUrl}/auth/google`;
}
