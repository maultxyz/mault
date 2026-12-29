import type { LiveActivity } from "expo-widgets";
import { scanSessionLiveActivity } from "@/features/widgets/components/scan-session-live-activity";
import { SCAN_SESSION_LIVE_ACTIVITY_URL } from "@/lib/constants/live-activity";
import type { ScanSessionLiveActivityProps } from "@/lib/interfaces/live-activity";

const endedActivityIds = new Set<string>();
let lastUpdateKey = "";

function endActivity(activity: LiveActivity<ScanSessionLiveActivityProps>): void {
  endedActivityIds.add(activity.getId());
  void activity.end("immediate").catch(() => {});
}

function runningActivity(): LiveActivity<ScanSessionLiveActivityProps> | null {
  const [activity, ...duplicates] = scanSessionLiveActivity
    .getInstances()
    .filter((instance) => !endedActivityIds.has(instance.getId()));
  duplicates.forEach(endActivity);
  return activity ?? null;
}

function updateKeyOf(activity: LiveActivity<ScanSessionLiveActivityProps>, props: ScanSessionLiveActivityProps): string {
  return `${activity.getId()}:${JSON.stringify(props)}`;
}

function updateRunningActivity(props: ScanSessionLiveActivityProps): boolean {
  const activity = runningActivity();
  if (!activity) return false;
  const updateKey = updateKeyOf(activity, props);
  if (updateKey === lastUpdateKey) return true;
  lastUpdateKey = updateKey;
  void activity.update(props).catch(() => {});
  return true;
}

export function showScanLiveActivity(props: ScanSessionLiveActivityProps): void {
  try {
    if (updateRunningActivity(props)) return;
    lastUpdateKey = updateKeyOf(scanSessionLiveActivity.start(props, SCAN_SESSION_LIVE_ACTIVITY_URL), props);
  } catch {
    lastUpdateKey = "";
  }
}

export function updateScanLiveActivity(props: ScanSessionLiveActivityProps): void {
  try {
    updateRunningActivity(props);
  } catch {
    lastUpdateKey = "";
  }
}

export function endScanLiveActivity(): void {
  lastUpdateKey = "";
  try {
    const activity = runningActivity();
    if (activity) endActivity(activity);
  } catch {}
}
