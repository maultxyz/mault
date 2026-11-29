import type { CommunityCountMetrics } from "@magic-vault/shared";
import { createCachedValue } from "./cached-value";
import { computePlatformStats } from "./platform-stats";

async function computeCommunityCountMetrics(): Promise<CommunityCountMetrics> {
  const { devices, users } = await computePlatformStats(["devices", "users"]);
  return { calibratedDevices: devices, users };
}

export const communityCountMetricsCache = createCachedValue(
  "publicMetrics.communityCounts",
  computeCommunityCountMetrics,
);
