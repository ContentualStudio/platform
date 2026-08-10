import type { InAppNotificationConnection } from "../../lib/in-app-notifications";
import type { InAppNotification } from "../../schemas/notifications.schema";

export interface InAppNotificationToastState {
  readonly notification: InAppNotification | null;
  readonly queuedLabel: string | null;
  readonly showReconnectingStatus: boolean;
}

export function deriveInAppNotificationToastState(input: {
  readonly activeNotification: InAppNotification | null;
  readonly connection: InAppNotificationConnection;
  readonly queuedNotificationCount: number;
}): InAppNotificationToastState | null {
  const showReconnectingStatus = input.connection === "reconnecting";

  if (input.activeNotification === null && !showReconnectingStatus) {
    return null;
  }

  return {
    notification: input.activeNotification,
    queuedLabel:
      input.queuedNotificationCount > 0
        ? `${input.queuedNotificationCount} more waiting`
        : null,
    showReconnectingStatus,
  };
}
