import type { ScanLockInfo } from "@magic-vault/shared";
import type { AnnouncementSeverity, BulkJob, NotificationTrayEntry, NotificationTrayGroups } from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { IconName } from "@/lib/interfaces/ui";

export type { ScanLockInfo };

export interface StreamReconnectPolicy {
  opened: () => void;
  delayAfterError: (event: { type: string; xhrStatus?: number }) => number;
}

export interface AppAlert {
  id: string;
  severity: AnnouncementSeverity;
  message: string;
  link?: string | null;
  isDismissible?: boolean;
}

export interface TrayNotification extends NotificationTrayEntry {
  icon: IconName;
  isSuccess?: boolean;
  message: string;
  detail?: string;
  opensExternalLink?: boolean;
  onPress?: () => void;
  onDismiss?: () => void;
  dismissLabel?: string;
  actions?: ReactNode;
}

export interface TrayNotifications extends NotificationTrayGroups<TrayNotification> {
  runningJobs: BulkJob[];
  hasBackgroundJobs: boolean;
  count: number;
}

export interface TrayNotificationListProps {
  title: string;
  action?: ReactNode;
  notifications: TrayNotification[];
}

export interface AlertsSheetProps {
  visible: boolean;
  notifications: TrayNotifications;
  onOpenBackgroundTasks: (() => void) | null;
  onClose: () => void;
}

export interface AlertsRefresh {
  refresh: () => Promise<boolean>;
  isRefreshing: boolean;
}
