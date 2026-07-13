"use client";

import * as React from "react";
import { Bell, Info, LineChart, Repeat, X, Zap } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type NotificationKind = "challenge" | "streak" | "insight" | "system";

interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  description: string;
  time: string;
  read: boolean;
}

const KIND_ICON: Record<NotificationKind, typeof Zap> = {
  challenge: Zap,
  insight: LineChart,
  streak: Repeat,
  system: Info,
};

const KIND_ICON_CLASS: Record<NotificationKind, string> = {
  challenge: "bg-accent/10 text-accent",
  insight: "bg-[#E8F0FF] text-[#0066cc] dark:bg-[#0066cc]/15",
  streak: "bg-[#E8FFE8] text-[#34c759] dark:bg-[#34c759]/15",
  system: "bg-surface text-muted",
};

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "1",
    kind: "challenge",
    title: "Day 2 challenge is ready",
    description: "Share Your Hook — film a 30-second video to grab attention.",
    time: "2 minutes ago",
    read: false,
  },
  {
    id: "2",
    kind: "streak",
    title: "7-day streak achieved!",
    description:
      "You've posted consistently for a full week. Keep the momentum going.",
    time: "3 hours ago",
    read: false,
  },
  {
    id: "3",
    kind: "insight",
    title: "Follower milestone: +500",
    description:
      "Your Instagram following grew by 500 this week. View your analytics.",
    time: "Yesterday",
    read: false,
  },
  {
    id: "4",
    kind: "system",
    title: "Instagram connected",
    description:
      "Your Instagram account was successfully linked. Analytics are now available.",
    time: "2 days ago",
    read: true,
  },
];

export function NotificationBell() {
  const [items, setItems] = React.useState(INITIAL_NOTIFICATIONS);

  const unreadCount = items.filter((item) => !item.read).length;

  function markAllRead() {
    setItems((current) => current.map((item) => ({ ...item, read: true })));
  }

  function dismiss(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <Popover>
      <PopoverTrigger
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        className="relative flex size-10 items-center justify-center rounded-full text-foreground/50 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Bell className="size-5" />
        {unreadCount > 0 ? (
          <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" />
        ) : null}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="flex max-h-[560px] w-[400px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-border bg-surface-raised p-0"
        sideOffset={12}
      >
        <div className="flex flex-shrink-0 items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-lg font-bold text-foreground">
              Notifications
            </span>
            {unreadCount > 0 ? (
              <span className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground">
                {unreadCount}
              </span>
            ) : null}
          </div>
          {unreadCount > 0 ? (
            <button
              className="text-[13px] font-semibold text-accent transition-opacity hover:opacity-80"
              onClick={markAllRead}
              type="button"
            >
              Mark all as read
            </button>
          ) : null}
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {items.length === 0 ? (
            <div className="px-5 py-10 text-center text-muted">
              <Bell className="mx-auto mb-3 size-8 opacity-20" />
              <p className="text-sm">You&apos;re all caught up</p>
            </div>
          ) : (
            items.map((item) => {
              const Icon = KIND_ICON[item.kind];

              return (
                <div
                  className={cn(
                    "group relative flex cursor-pointer gap-3.5 px-6 py-3.5 transition-colors hover:bg-foreground/[0.02]",
                    !item.read && "bg-accent/[0.04] hover:bg-accent/[0.08]",
                  )}
                  key={item.id}
                >
                  {!item.read ? (
                    <span className="absolute left-2.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-accent" />
                  ) : null}
                  <div
                    className={cn(
                      "flex size-10 flex-shrink-0 items-center justify-center rounded-xl",
                      KIND_ICON_CLASS[item.kind],
                    )}
                  >
                    <Icon className="size-[18px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-foreground">
                      {item.title}
                    </p>
                    <p className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">
                      {item.description}
                    </p>
                    <p className="mt-1 text-xs text-muted">{item.time}</p>
                  </div>
                  <button
                    aria-label="Dismiss notification"
                    className="absolute right-5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted opacity-0 transition-opacity hover:bg-foreground/5 group-hover:opacity-100 focus-visible:opacity-100"
                    onClick={(event) => {
                      event.stopPropagation();
                      dismiss(item.id);
                    }}
                    type="button"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
