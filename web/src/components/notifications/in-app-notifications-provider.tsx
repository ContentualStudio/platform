"use client";

import * as React from "react";
import { type InAppNotification } from "@/schemas/notifications.schema";
import {
  useInAppNotifications,
  type UseInAppNotificationsResult,
} from "@/hooks/use-in-app-notifications";

export interface InAppNotificationSurfaceProps {
  readonly notification: InAppNotification;
  readonly onAction: () => void;
  readonly onDismiss: () => void;
}

export type InAppNotificationSurface = (
  props: InAppNotificationSurfaceProps,
) => React.ReactNode;

export type InAppNotificationSurfaceMap = Partial<
  Record<NonNullable<InAppNotification["type"]>, InAppNotificationSurface>
>;

const InAppNotificationsContext = React.createContext<
  UseInAppNotificationsResult | null
>(null);

export function InAppNotificationsProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const value = useInAppNotifications();

  return (
    <InAppNotificationsContext.Provider value={value}>
      {children}
    </InAppNotificationsContext.Provider>
  );
}

export function useInAppNotificationsContext(): UseInAppNotificationsResult {
  const value = React.useContext(InAppNotificationsContext);

  if (!value) {
    throw new Error(
      "useInAppNotificationsContext must be used inside InAppNotificationsProvider.",
    );
  }

  return value;
}
