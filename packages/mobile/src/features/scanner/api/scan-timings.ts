import { queryOptions } from "@tanstack/react-query";
import { SCAN_TIMING_PATH, ScanTiming, type Result, type ScanTimingRecord } from "@magic-vault/shared";
import { apiGet, apiPost } from "@/lib/api/client";

export const scanTimingSettingsQueryOptions = (orgId: string | null) =>
  queryOptions({
    queryKey: ["scan-timing-settings", orgId] as const,
    queryFn: () =>
      apiGet<Result<{ enabled: boolean }>>(`/api${SCAN_TIMING_PATH}/settings`).then(
        (result) => result.data?.enabled === true,
      ),
    enabled: !!orgId,
    staleTime: 5_000,
  });

export function createPhoneScanTiming(sessionId: string): ScanTiming {
  const timing = new ScanTiming("browser", "browser-capture", (record: ScanTimingRecord) => {
    void apiPost(`/api${SCAN_TIMING_PATH}`, record).catch(() =>
      console.warn("[scan-timing] report upload failed"),
    );
  });
  timing.sessionId = sessionId;
  return timing;
}
