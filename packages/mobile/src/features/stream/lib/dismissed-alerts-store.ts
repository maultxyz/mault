import { DISMISSED_ALERT_IDS_KEY } from "@/lib/constants/storage-keys";
import { DISMISSED_ALERT_IDS_MAX } from "@/lib/constants/stream";
import { readKvJson, writeKvJson } from "@/lib/storage/kv";

const listeners = new Set<() => void>();
let dismissedAlertIds: readonly string[] | null = null;

export function readDismissedAlertIds(): readonly string[] {
  dismissedAlertIds ??= readKvJson<string[]>(DISMISSED_ALERT_IDS_KEY, []);
  return dismissedAlertIds;
}

export function subscribeToDismissedAlerts(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function dismissAlert(alertId: string): void {
  const saved = readDismissedAlertIds();
  if (saved.includes(alertId)) return;
  dismissedAlertIds = [...saved, alertId].slice(-DISMISSED_ALERT_IDS_MAX);
  writeKvJson(DISMISSED_ALERT_IDS_KEY, dismissedAlertIds);
  for (const listener of listeners) listener();
}
