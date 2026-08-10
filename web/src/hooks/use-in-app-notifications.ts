"use client";

import * as React from "react";
import {
  inAppNotificationStreamEventSchema,
  type InAppNotificationStreamEvent,
} from "../schemas/notifications.schema";
import {
  dismissInAppNotification,
  fetchInAppNotifications,
  inAppNotificationStreamUrl,
  markAllInAppNotificationsRead,
  markInAppNotificationRead,
} from "../services/notifications.service";
import {
  initialInAppNotificationState,
  reduceInAppNotifications,
  type InAppNotificationState,
} from "../lib/in-app-notifications";

export interface UseInAppNotificationsResult extends InAppNotificationState {
  readonly markRead: (id: string) => Promise<void>;
  readonly markAllRead: () => Promise<void>;
  readonly dismiss: (id: string) => Promise<void>;
}

export function parseInAppNotificationEvent(
  event: MessageEvent<unknown>,
): InAppNotificationStreamEvent | null {
  if (typeof event.data !== "string") {
    return null;
  }

  try {
    return inAppNotificationStreamEventSchema.parse(JSON.parse(event.data));
  } catch {
    return null;
  }
}

export function useInAppNotifications(): UseInAppNotificationsResult {
  const [state, dispatch] = React.useReducer(
    reduceInAppNotifications,
    initialInAppNotificationState,
  );

  React.useEffect(() => {
    let disposed = false;
    let hasOpened = false;
    let hasCompletedHydration = false;
    let hydrationPending = true;
    let reconciliation: Promise<void> | null = null;
    const bufferedEvents: InAppNotificationStreamEvent[] = [];
    const source = new EventSource(inAppNotificationStreamUrl(), {
      withCredentials: true,
    });

    const dispatchStreamEvent = (event: InAppNotificationStreamEvent) => {
      if (hydrationPending) {
        bufferedEvents.push(event);
        return;
      }

      dispatch({ type: "stream", event });
    };

    const reconcile = async () => {
      if (reconciliation) {
        return reconciliation;
      }

      hydrationPending = true;
      const request = (async () => {
        try {
          const response = await fetchInAppNotifications();
          if (disposed) {
            return;
          }

          // Hydration is authoritative and replaces the page. Take the
          // buffered events only after that replacement, then replay the
          // events captured during this fetch in their arrival order.
          dispatch({ type: "hydrate", response });
          const pending = bufferedEvents.splice(0);
          pending.forEach((event) => dispatch({ type: "stream", event }));
          hydrationPending = false;
          hasCompletedHydration = true;
          dispatch({ type: "connection", connection: "ready" });
        } catch {
          if (disposed) {
            return;
          }

          if (hasCompletedHydration) {
            const pending = bufferedEvents.splice(0);
            pending.forEach((event) => dispatch({ type: "stream", event }));
          }

          // Keep buffering while disconnected. A failed reconnect does not
          // make the current page authoritative; the next successful open
          // will replace it and reconcile again.
          hydrationPending = true;
          dispatch({
            type: "connection",
            connection: hasCompletedHydration ? "reconnecting" : "error",
          });
        } finally {
          reconciliation = null;
        }
      })();

      reconciliation = request;
      return request;
    };

    const eventNames = [
      "notification.created",
      "notification.updated",
      "notification.dismissed",
      "notifications.read_all",
      "heartbeat",
    ] as const;
    const listeners = eventNames.map((eventName) => {
      const listener = (event: Event) => {
        const parsed = parseInAppNotificationEvent(event as MessageEvent<unknown>);
        if (parsed) {
          dispatchStreamEvent(parsed);
        }
      };
      source.addEventListener(eventName, listener);
      return { eventName, listener };
    });

    source.onopen = () => {
      if (disposed) {
        return;
      }

      const reconnect = hasOpened;
      hasOpened = true;
      dispatch({
        type: "connection",
        connection: reconnect ? "reconnecting" : "loading",
      });
      void reconcile();
    };

    source.onerror = () => {
      if (disposed) {
        return;
      }

      hydrationPending = true;
      dispatch({ type: "connection", connection: "reconnecting" });
    };

    return () => {
      disposed = true;
      hydrationPending = true;
      for (const { eventName, listener } of listeners) {
        source.removeEventListener(eventName, listener);
      }
      source.close();
    };
  }, []);

  const markRead = React.useCallback(async (id: string) => {
    const response = await markInAppNotificationRead(id);
    dispatch({
      type: "stream",
      event: {
        type: "notification.updated",
        notification: response.notification,
        unreadCount: response.unreadCount,
      },
    });
  }, []);

  const markAllRead = React.useCallback(async () => {
    const response = await markAllInAppNotificationsRead();
    dispatch({ type: "hydrate", response });
  }, []);

  const dismiss = React.useCallback(async (id: string) => {
    const response = await dismissInAppNotification(id);
    dispatch({
      type: "stream",
      event: {
        type: "notification.dismissed",
        notificationId: response.notificationId,
        unreadCount: response.unreadCount,
      },
    });
  }, []);

  return { ...state, markRead, markAllRead, dismiss };
}
