import {
  parseSerialReply,
  sorterWifiUpdateUrl,
  statusDiagnostics,
  statusWifiUpdate,
  type SorterDiagnostics,
  type SorterWifiUpdateStatus,
} from "@magic-vault/shared";
import { useCallback, useEffect, useState } from "react";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { API_BASE } from "@/lib/constants/config";
import {
  BUSY_PHASES,
  SORTER_STATUS_DETAILS_REFETCH_MS,
  SORTER_STATUS_DETAILS_RESPONSE_TIMEOUT_MS,
  SORTER_WIFI_UPDATE_REFETCH_MS,
} from "@/lib/constants/sorter";
import type { SorterStatusDetails, SorterWifiUpdateStartResult } from "@/lib/interfaces/sorter";

export function useSorterStatusDetails(enabled: boolean): SorterStatusDetails {
  const { isReady, phase, sendRequest } = useSorter();
  const [diagnostics, setDiagnostics] = useState<SorterDiagnostics | null>(null);
  const [wifiUpdate, setWifiUpdate] = useState<SorterWifiUpdateStatus | null>(null);
  const isActive = enabled && isReady;
  const isBusy = (BUSY_PHASES as readonly string[]).includes(phase);
  const isUpdating = wifiUpdate?.state === "downloading" || wifiUpdate?.state === "ready";

  const refresh = useCallback(async () => {
    const { line } = await sendRequest({ getHealth: true }, SORTER_STATUS_DETAILS_RESPONSE_TIMEOUT_MS);
    const status = line ? parseSerialReply(line) : null;
    if (!status) return;
    setDiagnostics(statusDiagnostics(status));
    setWifiUpdate(statusWifiUpdate(status));
  }, [sendRequest]);

  useEffect(() => {
    if (!isActive) {
      setDiagnostics(null);
      setWifiUpdate(null);
      return;
    }
    if (isBusy) return;
    void refresh();
    const id = setInterval(
      () => void refresh(),
      isUpdating ? SORTER_WIFI_UPDATE_REFETCH_MS : SORTER_STATUS_DETAILS_REFETCH_MS,
    );
    return () => clearInterval(id);
  }, [isActive, isBusy, isUpdating, refresh]);

  const startWifiUpdate = useCallback(
    async (version: string): Promise<SorterWifiUpdateStartResult> => {
      const url = sorterWifiUpdateUrl(API_BASE, version);
      if (!url) return { ok: false, error: null };
      const { line } = await sendRequest({ otaUpdate: { url } }, SORTER_STATUS_DETAILS_RESPONSE_TIMEOUT_MS);
      const reply = line ? parseSerialReply(line) : null;
      if (reply?.status !== "ok") {
        return { ok: false, error: typeof reply?.error === "string" ? reply.error : null };
      }
      setWifiUpdate({ state: "downloading", progress: 0, error: null });
      return { ok: true };
    },
    [sendRequest],
  );

  return { diagnostics, wifiUpdate, startWifiUpdate };
}
