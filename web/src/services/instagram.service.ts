import { apiFetch } from "@/lib/api-client";

export class InstagramServiceError extends Error {
  constructor(
    message: string,
    readonly code = "INSTAGRAM_REQUEST_FAILED",
  ) {
    super(message);
    this.name = "InstagramServiceError";
  }
}

export async function disconnectInstagram(): Promise<void> {
  const result = await apiFetch("/instagram/disconnect", { method: "POST" });

  if (!result.response.ok) {
    const payload = result.rawPayload as { code?: string; message?: string };

    throw new InstagramServiceError(
      payload.message ?? "We couldn't disconnect Instagram. Try again.",
      payload.code,
    );
  }
}
