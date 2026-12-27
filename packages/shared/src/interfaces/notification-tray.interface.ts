import type { AnnouncementSeverity } from "./announcement.interface";

export interface NotificationTrayEntry {
  id: string;
  severity: AnnouncementSeverity;
  needsAction: boolean;
  occurredAt: string | null;
}

export interface NotificationTrayGroups<TEntry extends NotificationTrayEntry> {
  needsAction: TEntry[];
  updates: TEntry[];
}
