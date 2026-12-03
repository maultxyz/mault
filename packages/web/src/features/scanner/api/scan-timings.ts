import { fetchWithAuthRetry } from "@/lib/api/client";
import { queryOptions } from "@tanstack/react-query";
import {
  ScanTiming,
  SCAN_TIMING_PATH,
  type ScanTimingRecord,
  type ScanTimingState,
} from "@magic-vault/shared";

async function timingRequest<T>(
  orgId: string,
  method: string,
  suffix = "",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const { res } = await fetchWithAuthRetry(`/api${SCAN_TIMING_PATH}${suffix}`, {
    method,
    signal,
    headers: { "Content-Type": "application/json", "X-Org-Id": orgId },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Timing request failed (${res.status})`);
  const result = await res.json();
  if (!result.success) throw new Error("Timing request failed");
  return result.data;
}

export const scanTimingSettingsOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: ["scan-timing-settings", orgId],
    enabled: !!orgId,
    queryFn: ({ signal }) =>
      timingRequest<{ enabled: boolean }>(
        orgId!,
        "GET",
        "/settings",
        undefined,
        signal,
      ),
    staleTime: 5_000,
  });

export const scanTimingReportOptions = (orgId: string | undefined) =>
  queryOptions({
    queryKey: ["scan-timing-report", orgId],
    enabled: !!orgId,
    queryFn: ({ signal }) =>
      timingRequest<ScanTimingState>(orgId!, "GET", "", undefined, signal),
    staleTime: 0,
  });

export function configureScanTiming(orgId: string, enabled: boolean) {
  return timingRequest<ScanTimingState>(orgId, "PUT", "", { enabled });
}

export function clearScanTiming(orgId: string) {
  return timingRequest<ScanTimingState>(orgId, "DELETE");
}

export function createBrowserScanTiming(orgId: string, sessionId: string) {
  const timing = new ScanTiming(
    "browser",
    "browser-capture",
    (record: ScanTimingRecord) => {
      void timingRequest(orgId, "POST", "", record).catch(() =>
        console.warn("[scan-timing] report upload failed"),
      );
    },
  );
  timing.sessionId = sessionId;
  return timing;
}
