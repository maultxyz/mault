import type { AnnouncementSeverity, BulkJob, NotificationTrayEntry } from "@magic-vault/shared";
import type { ComponentType, ReactElement, ReactNode } from "react";

export type AlertSeverity = AnnouncementSeverity;

export interface AppAlert {
  id: string;
  severity: AlertSeverity;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  message: ReactNode;
  link?: string | null;
  actions?: ReactNode;
  isClearable?: boolean;
}

export interface TrayNotification extends NotificationTrayEntry {
  icon: AppAlert["icon"];
  iconClass?: string;
  message: ReactNode;
  detail?: string;
  path?: string;
  externalLink?: string | null;
  actions?: ReactNode;
  dismissLabel?: string;
  onOpen?: () => void;
  onDismiss?: () => void;
}

export interface TrayNotifications {
  needsAction: TrayNotification[];
  updates: TrayNotification[];
  runningJobs: BulkJob[];
  unseenCount: number;
}

export interface AppAlertsContextValue {
  visibleAlerts: AppAlert[];
  trayAlerts: AppAlert[];
  portals: ReactNode;
  dismiss: (id: string) => void;
  clear: (id: string) => void;
}

export interface TrayNotificationRowProps {
  notification: TrayNotification;
  onDismissed: () => void;
}

export interface TrayGroupProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

export interface AlertTrayTriggerProps {
  trigger: (count: number) => ReactElement;
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  align?: "start" | "center" | "end";
}

export interface AlertTrayRefresh {
  refresh: () => Promise<boolean>;
  isRefreshing: boolean;
}
