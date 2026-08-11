"use server";

import { cookies } from "next/headers";
import { serverApiBaseUrl } from "@/lib/api-client";
import {
  notificationPreferenceUpdateSchema,
  type NotificationPreferenceUpdate,
} from "@/schemas/notifications.schema";
import {
  parseNotificationPreferencesActionResponse,
  type NotificationPreferencesActionResult,
} from "@/lib/notification-preference-actions";

async function requestNotificationPreferences(
  method: "GET" | "PATCH",
  body: NotificationPreferenceUpdate | undefined,
  fallbackMessage: string,
): Promise<NotificationPreferencesActionResult> {
  try {
    const cookieHeader = (await cookies()).toString();
    const response = await fetch(`${serverApiBaseUrl}/notifications/preferences`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    });
    const rawPayload = await response.json().catch(() => ({}));

    return parseNotificationPreferencesActionResponse(
      response,
      rawPayload,
      fallbackMessage,
    );
  } catch {
    return {
      ok: false,
      code: "NOTIFICATION_REQUEST_FAILED",
      message: fallbackMessage,
    };
  }
}

export async function getNotificationPreferencesAction(): Promise<NotificationPreferencesActionResult> {
  return requestNotificationPreferences(
    "GET",
    undefined,
    "We couldn't load your notification preferences. Try again.",
  );
}

export async function setNotificationPreferenceAction(
  input: NotificationPreferenceUpdate,
): Promise<NotificationPreferencesActionResult> {
  const parsed = notificationPreferenceUpdateSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_NOTIFICATION_PREFERENCE",
      message: "The notification preference is invalid.",
    };
  }

  return requestNotificationPreferences(
    "PATCH",
    parsed.data,
    "We couldn't save your notification preference. Try again.",
  );
}
