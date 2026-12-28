import { NOTIFICATION_SEVERITY_ORDER } from "./constants/notification-tray.constant";
import type { NotificationTrayEntry, NotificationTrayGroups } from "./interfaces/notification-tray.interface";

function occurredTime({ occurredAt }: NotificationTrayEntry): number {
  return occurredAt ? new Date(occurredAt).getTime() : 0;
}

export function groupNotificationTrayEntries<TEntry extends NotificationTrayEntry>(
  entries: readonly TEntry[],
): NotificationTrayGroups<TEntry> {
  const newestFirst = [...entries].sort((first, second) => occurredTime(second) - occurredTime(first));
  return {
    needsAction: newestFirst
      .filter(({ needsAction }) => needsAction)
      .sort(
        (first, second) =>
          NOTIFICATION_SEVERITY_ORDER[first.severity] - NOTIFICATION_SEVERITY_ORDER[second.severity],
      ),
    updates: newestFirst.filter(({ needsAction }) => !needsAction),
  };
}
