import type { EntityManager } from "typeorm";
import type { NotificationType } from "./notification-registry";

export interface InAppNotificationView {
  readonly id: string;
  readonly type: NotificationType | null;
  readonly title: string;
  readonly description: string;
  readonly actionUrl: string | null;
  readonly read: boolean;
  readonly createdAt: string;
}

export interface InAppNotificationsResponse {
  readonly notifications: readonly InAppNotificationView[];
  readonly unreadCount: number;
}

export interface InAppNotificationMutationResponse {
  readonly notification: InAppNotificationView;
  readonly unreadCount: number;
}

export interface DismissInAppNotificationResponse {
  readonly notificationId: string;
  readonly unreadCount: number;
}

export type InAppNotificationStreamEvent =
  | {
      readonly type: "notification.created";
      readonly notification: InAppNotificationView;
      readonly unreadCount: number;
    }
  | {
      readonly type: "notification.updated";
      readonly notification: InAppNotificationView;
      readonly unreadCount: number;
    }
  | {
      readonly type: "notification.dismissed";
      readonly notificationId: string;
      readonly unreadCount: number;
    }
  | { readonly type: "notifications.read_all"; readonly unreadCount: 0 }
  | { readonly type: "heartbeat" };

export interface CreateInAppNotificationInput {
  readonly userId: string;
  readonly notificationType: NotificationType | null;
  readonly title: string;
  readonly message: string;
  readonly actionUrl?: string | null;
  readonly dedupeKey: string;
  readonly sourceEngineMessageId?: string | null;
  readonly sourceRuleId?: string | null;
  readonly sourceEventId?: string | null;
}

export const NOTIFICATIONS_REALTIME_PUBLISHER = Symbol(
  "NOTIFICATIONS_REALTIME_PUBLISHER",
);

export interface NotificationsRealtimePublisher {
  enqueue(
    manager: EntityManager,
    userId: string,
    event: InAppNotificationStreamEvent,
  ): Promise<void>;
}
