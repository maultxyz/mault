import { useSerial } from "@/features/scanner/api/use-serial";
import { API_BASE } from "@/lib/constants/api";
import {
  SORTER_STATUS_DETAILS_REFETCH_MS,
  SORTER_STATUS_DETAILS_RESPONSE_TIMEOUT_MS,
  SORTER_WIFI_UPDATE_REFETCH_MS,
} from "@/lib/constants/sorter-status-details";
import type {
  SorterStatusDetails,
  SorterWifiUpdateStartResult,
} from "@/lib/interfaces/sorter-status-details";
import {
  parseSerialReply,
  sorterWifiUpdateUrl,
  statusDiagnostics,
  statusWifiUpdate,
  type SorterDiagnostics,
  type SorterWifiUpdateStatus,
} from "@magic-vault/shared";
import { useCallback, useEffect, useState } from "react";

export function useSorterStatusDetails(enabled: boolean): SorterStatusDetails {
  const { isReady, sendRequest, isRouteBusy } = useSerial();
  const [diagnostics, setDiagnostics] = useState<SorterDiagnostics | null>(
    null,
  );
  const [wifiUpdate, setWifiUpdate] = useState<SorterWifiUpdateStatus | null>(
    null,
  );
  const isActive = enabled && isReady;
  const isUpdating =
    wifiUpdate?.state === "downloading" || wifiUpdate?.state === "ready";

  const refresh = useCallback(async () => {
    if (isRouteBusy()) return;
    const { line } = await sendRequest(
      { getHealth: true },
      SORTER_STATUS_DETAILS_RESPONSE_TIMEOUT_MS,
    );
    const status = line ? parseSerialReply(line) : null;
    if (!status) return;
    setDiagnostics(statusDiagnostics(status));
    setWifiUpdate(statusWifiUpdate(status));
  }, [sendRequest, isRouteBusy]);

  useEffect(() => {
    if (!isActive) {
      setDiagnostics(null);
      setWifiUpdate(null);
      return;
    }
    void refresh();
    const id = setInterval(
      () => void refresh(),
      isUpdating ? SORTER_WIFI_UPDATE_REFETCH_MS : SORTER_STATUS_DETAILS_REFETCH_MS,
    );
    return () => clearInterval(id);
  }, [isActive, isUpdating, refresh]);

  const startWifiUpdate = useCallback(
    async (version: string): Promise<SorterWifiUpdateStartResult> => {
      const apiOrigin = new URL(
        API_BASE || window.location.origin,
        window.location.origin,
      ).toString();
      const url = sorterWifiUpdateUrl(apiOrigin, version);
      if (!url) return { ok: false, error: null };
      const { line } = await sendRequest(
        { otaUpdate: { url } },
        SORTER_STATUS_DETAILS_RESPONSE_TIMEOUT_MS,
      );
      const reply = line ? parseSerialReply(line) : null;
      if (reply?.status !== "ok") {
        return {
          ok: false,
          error: typeof reply?.error === "string" ? reply.error : null,
        };
      }
      setWifiUpdate({ state: "downloading", progress: 0, error: null });
      return { ok: true };
    },
    [sendRequest],
  );

  return { diagnostics, wifiUpdate, startWifiUpdate };
}
