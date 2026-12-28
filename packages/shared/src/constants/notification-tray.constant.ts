import type { AnnouncementSeverity } from "../interfaces/announcement.interface";

export const NOTIFICATION_SEVERITY_ORDER: Record<AnnouncementSeverity, number> = {
  danger: 0,
  warning: 1,
  info: 2,
};
