import {
  notificationPreferencesResponseSchema,
  type NotificationPreferencesResponse,
} from "../schemas/notifications.schema";

export type NotificationPreferencesActionResult =
  | {
      ok: true;
      preferences: NotificationPreferencesResponse["preferences"];
    }
  | {
      ok: false;
      code: string;
      message: string;
    };

export function parseNotificationPreferencesActionResponse(
  response: Response,
  rawPayload: unknown,
  fallbackMessage: string,
): NotificationPreferencesActionResult {
  if (!response.ok) {
    const payload = rawPayload as {
      code?: unknown;
      message?: unknown;
    };

    return {
      ok: false,
      code:
        typeof payload.code === "string"
          ? payload.code
          : "NOTIFICATION_REQUEST_FAILED",
      message:
        typeof payload.message === "string"
          ? payload.message
          : fallbackMessage,
    };
  }

  try {
    const parsed = notificationPreferencesResponseSchema.parse(rawPayload);
    return { ok: true, preferences: parsed.preferences };
  } catch {
    return {
      ok: false,
      code: "INVALID_NOTIFICATION_RESPONSE",
      message: fallbackMessage,
    };
  }
}
